import { clientAddress, previewLimiter, ShareRate, shareHeaders, shareMissing, shareLimited } from '../shares/security.js';
import {
  ArgumentsHost, Catch, type CanActivate, type ExceptionFilter, ExecutionContext,
  ForbiddenException, HttpException, Injectable, SetMetadata,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { createHmac, randomUUID, timingSafeEqual } from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { IdentityService, type Subject } from './identity.service.js';
import { StepUpRequired } from '../permissions/fresh-mfa.js';
import { ReleaseError } from '../releases/errors.js';
import { CategoryInUse } from '../editorial/contracts.js';
import { AuthSettings } from './settings.js';
import { trustedClientAddress } from '../gateway.js';
import { frontendOrigins } from '../config.js';
import type { PermissionService } from '../permissions/permission.service.js';

export const PUBLIC = Symbol('public-route');
export const Public = () => SetMetadata(PUBLIC, true);
export type AuthRequest = IncomingMessage & { path: string; subject: Subject;
  permissionSession?: Awaited<ReturnType<PermissionService['load']>>;
  access?: { restricted: boolean; assuranceLevel: string; mfaVerifiedAt: Date | null; passwordOnlyAdmin: boolean } };

export function cookieValue(req: IncomingMessage, name: string) {
  const values = (req.headers.cookie ?? '').split(';').map(s => s.trim()).filter(s => s.startsWith(name + '='));
  if (values.length !== 1) return;
  const raw = values[0].slice(name.length + 1);
  return /^[\w-]{43}$/.test(raw) ? raw : undefined;
}

export function csrf(secret: string, cookie: string) {
  return createHmac('sha256', secret).update('csrf:' + cookie).digest('base64url');
}

@Injectable()
export class SessionGuard implements CanActivate {
  private readonly buckets = new Map<string, { until: number; count: number }>();
  private sweepAt = 0;

  constructor(private readonly reflector: Reflector, private readonly identity: IdentityService,
    private readonly config: AuthSettings) {}

  private limit(req: AuthRequest, res: ServerResponse, cookie?: string) {
    if(req.path.toLowerCase().startsWith('/preview/')) { previewLimiter.take(clientAddress(req)); return; }
    const now = Date.now();
    if (now >= this.sweepAt) {
      for (const [key, b] of this.buckets) if (b.until <= now) this.buckets.delete(key);
      this.sweepAt = now + 60000;
    }
    // Only the authenticated gateway can replace the socket identity.
    const read = req.method === 'GET' && req.path.startsWith('/public/');
    const contact = req.method === 'POST' && req.path === '/contact';
    const reader = req.path.startsWith('/reader/') || req.path.startsWith('/client/');
    // Navigation and dashboard refreshes must not consume the sign-in budget.
    // Both buckets retain the same per-client limit. Writes stay with identity.
    const staffRead = req.method === 'GET' && req.path.startsWith('/admin/');
    const sessionRead = req.method === 'GET' && (req.path === '/me' || req.path === '/auth/sessions');
    // Anonymous menu probes do not read the database. Budget them like public reads.
    const anonymousSession = sessionRead && req.path === '/me' && !cookie;
    const group = reader ? 'reader' : read ? 'discovery' : contact ? 'contact' : staffRead ? 'staff-read'
      : anonymousSession ? 'anonymous-session' : sessionRead ? 'session-read' : 'identity';
    const key = group + ':' + trustedClientAddress(req);
    let b = this.buckets.get(key);
    if (!b || b.until <= now) {
      if (!b && this.buckets.size >= 10000) {
        res.setHeader('Retry-After', String(Math.max(1, Math.ceil((this.sweepAt - now) / 1000))));
        throw new HttpException('Rate limited', 429);
      }
      b = { until: now + 60000, count: 0 };
      this.buckets.set(key, b);
    }
    if (++b.count > (reader || read || anonymousSession ? 900 : contact ? 5 : 120)) {
      res.setHeader('Retry-After', String(Math.ceil((b.until - now) / 1000)));
      throw new HttpException('Rate limited', 429);
    }
  }

  async canActivate(ctx: ExecutionContext) {
    const req = ctx.switchToHttp().getRequest<AuthRequest>();
    const res = ctx.switchToHttp().getResponse<ServerResponse>();
    const isPublic = this.reflector.getAllAndOverride<boolean>(PUBLIC, [ctx.getHandler(), ctx.getClass()]);
    const write = !['GET','HEAD','OPTIONS'].includes(req.method ?? '');
    const cookie = isPublic ? undefined : cookieValue(req, this.config.values.COOKIE_NAME);
    if(req.path.startsWith('/reader') && (Object.keys((req as AuthRequest & {query:Record<string,unknown>}).query??{}).some(k=>k!=='page') || req.headers['userid'] || req.headers['user-id'] || req.headers['x-user-id'])) throw new HttpException('Invalid request',400);
    if (!isPublic || !['/health', '/health/ready'].includes(req.path)) {
      res.setHeader('Cache-Control', 'no-store');
      this.limit(req, res, cookie);
    }
    if (write && !frontendOrigins(process.env).includes(String(req.headers.origin ?? ''))) throw new ForbiddenException();
    if (isPublic) return true;
    req.subject = await this.identity.resolve(cookie);
    if (write) {
      const expected = Buffer.from(csrf(this.config.values.AUTH_SECRET, cookie!));
      const supplied = req.headers['x-csrf-token'];
      if (typeof supplied !== 'string' || Buffer.byteLength(supplied) !== expected.length ||
          !timingSafeEqual(expected, Buffer.from(supplied))) throw new ForbiddenException();
    }
    return true;
  }
}

@Catch()
export class SafeErrorFilter implements ExceptionFilter {
  catch(error: unknown, host: ArgumentsHost) {
    const res = host.switchToHttp().getResponse<ServerResponse>();
    const status = error instanceof HttpException ? error.getStatus() : 500;
    if(error instanceof ShareRate)res.setHeader('Retry-After',String(error.retryAfter));
    if(host.switchToHttp().getRequest<AuthRequest>().path.toLowerCase().startsWith('/preview/')){
      res.writeHead(error instanceof ShareRate?429:404, {...shareHeaders,'Content-Type':'application/json'});
      res.end(JSON.stringify(error instanceof ShareRate?shareLimited:shareMissing));return;
    }

    // Preserve the established public readiness contract.
    if (host.switchToHttp().getRequest<AuthRequest>().path === '/health/ready' && status === 503) {
      res.writeHead(503, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
      res.end(JSON.stringify({ status: 'degraded' }));
      return;
    }
    const messages: Record<number, [string,string]> = {
      400: ['invalid_request','Invalid request'], 401: ['unauthorized','Authentication required'],
      403: ['forbidden','Access denied'], 404: ['not_found','Resource unavailable'],
      409: ['conflict','Request conflicts with current state'],
      413: ['too_large','Request too large'], 429: ['rate_limited','Too many requests'],
      503: ['service_unavailable','Service temporarily unavailable'],
    };
    if (error instanceof ReleaseError) {
      res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
      res.end(JSON.stringify({...error.details, requestId: randomUUID()})); return;
    }
    const [code, message] = error instanceof StepUpRequired ? ['step_up_required', 'Verify MFA again'] : error instanceof CategoryInUse ? ['category_in_use','This category is used by a release, saved version, reader follow, organisation or city and cannot be deleted.'] : messages[status] ?? ['internal_error','Request could not be completed'];
    res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
    res.end(JSON.stringify({ code, message, requestId: randomUUID() }));
  }
}
