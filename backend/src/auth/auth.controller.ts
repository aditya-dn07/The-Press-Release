import { BadRequestException, Body, Controller, Delete, Get, HttpCode, Param, Post, Req, Res, ServiceUnavailableException } from '@nestjs/common';
import type { ServerResponse } from 'node:http';
import { z } from 'zod';
import { IdentityService } from './identity.service.js';
import { Public, cookieValue, csrf, type AuthRequest } from './http-security.js';
import { AuthSettings } from './settings.js';
import { RestrictedAllowed } from '../permissions/permission.guard.js';
import { MailDeliveryError } from './mail.js';

const email = z.string().trim().toLowerCase().max(254).pipe(z.email());
const password = z.string().min(12).max(256);
const token = z.string().regex(/^[A-Za-z0-9_-]{43}$/);
const empty = z.strictObject({});
const accepted = { accepted: true };
async function acceptedDelivery(action: () => Promise<unknown>) {
  try { await action(); } catch (error) {
    // A provider outage must not reveal which address has an account/challenge.
    // The challenge remains available for the existing resend/recovery flow.
    if (!(error instanceof MailDeliveryError)) throw error;
  }
}

function validate<T>(schema: z.ZodType<T>, value: unknown): T {
  const result = schema.safeParse(value);
  if (!result.success) throw new BadRequestException();
  return result.data;
}

@Controller()
export class AuthController {
  constructor(private readonly identity: IdentityService, private readonly config: AuthSettings) {}

  private requireMail() {
    if (this.config.values?.MAIL_TRANSPORT === 'disabled') throw new ServiceUnavailableException();
  }

  @Public() @Post('auth/register') @HttpCode(202)
  async register(@Body() body: unknown) {
    this.requireMail();
    const input = validate(z.strictObject({ email, name: z.string().trim().min(1).max(120), password, newsletter: z.boolean().optional() }), body);
    await acceptedDelivery(() => this.identity.register(input.email, input.name, input.password, input.newsletter));
    return accepted;
  }

  @Public() @Post('auth/verification/resend') @HttpCode(202)
  async resend(@Body() body: unknown) {
    this.requireMail();
    const address = validate(z.strictObject({ email }), body).email;
    await acceptedDelivery(() => this.identity.request(address, 'verify_email'));
    return accepted;
  }

  @Public() @Post('auth/password-reset/request') @HttpCode(202)
  async requestReset(@Body() body: unknown) {
    this.requireMail();
    const address = validate(z.strictObject({ email }), body).email;
    await acceptedDelivery(() => this.identity.request(address, 'reset_password'));
    return accepted;
  }

  @Public() @Post('auth/verify-email') @HttpCode(204)
  async verify(@Body() body: unknown) {
    await this.identity.consume('verify_email', validate(z.strictObject({ token }), body).token);
  }

  @Public() @Post('auth/password-reset/confirm') @HttpCode(204)
  async reset(@Body() body: unknown) {
    const input = validate(z.strictObject({ token, newPassword: password }), body);
    await this.identity.consume('reset_password', input.token, input.newPassword);
  }

  @Public() @Post('auth/login') @HttpCode(200)
  async login(@Body() body: unknown, @Req() req: AuthRequest, @Res({ passthrough: true }) res: ServerResponse) {
    const input = validate(z.strictObject({ email, password: z.string().min(1).max(256) }), body);
    const raw = await this.identity.login(input.email, input.password, cookieValue(req, this.config.values.COOKIE_NAME));
    res.setHeader('Set-Cookie', this.config.cookie(raw));
    return { csrfToken: csrf(this.config.values.AUTH_SECRET, raw) };
  }

  @Public() @Post('auth/staff-login') @HttpCode(200)
  async staffLogin(@Body() body: unknown, @Req() req: AuthRequest, @Res({ passthrough: true }) res: ServerResponse) {
    const input = validate(z.strictObject({ email, password: z.string().min(1).max(256) }), body);
    const raw = await this.identity.login(input.email, input.password, cookieValue(req, this.config.values.COOKIE_NAME), true);
    res.setHeader('Set-Cookie', this.config.cookie(raw));
    return { csrfToken: csrf(this.config.values.AUTH_SECRET, raw) };
  }

  @Get('me') @RestrictedAllowed()
  async me(@Req() req: AuthRequest) {
    return { ...await this.identity.me(req.subject), role: 'Reader', session: req.access,
      csrfToken: csrf(this.config.values.AUTH_SECRET, cookieValue(req, this.config.values.COOKIE_NAME)!) };
  }

  @Get('auth/sessions')
  sessions(@Req() req: AuthRequest) { return this.identity.list(req.subject); }

  @Delete('auth/sessions/:id') @HttpCode(204)
  async revoke(@Param('id') id: string, @Body() body: unknown, @Req() req: AuthRequest,
    @Res({ passthrough: true }) res: ServerResponse) {
    validate(empty, body ?? {});
    await this.identity.revoke(req.subject, 'session_revoked', validate(z.uuid(), id));
    if (req.subject.sessionId === id) res.setHeader('Set-Cookie', this.config.cookie('', true));
  }

  @Post('auth/logout') @HttpCode(204) @RestrictedAllowed()
  async logout(@Body() body: unknown, @Req() req: AuthRequest, @Res({ passthrough: true }) res: ServerResponse) {
    validate(empty, body ?? {});
    await this.identity.revoke(req.subject, 'logout');
    res.setHeader('Set-Cookie', this.config.cookie('', true));
  }

  @Post('auth/logout-everywhere') @HttpCode(204)
  async logoutEverywhere(@Body() body: unknown, @Req() req: AuthRequest, @Res({ passthrough: true }) res: ServerResponse) {
    validate(empty, body ?? {});
    await this.identity.revoke(req.subject, 'logout_everywhere');
    res.setHeader('Set-Cookie', this.config.cookie('', true));
  }

  @Post('auth/password/change') @HttpCode(204)
  async change(@Body() body: unknown, @Req() req: AuthRequest, @Res({ passthrough: true }) res: ServerResponse) {
    const input = validate(z.strictObject({ currentPassword: z.string().min(1).max(256), newPassword: password }), body);
    await this.identity.change(req.subject, input.currentPassword, input.newPassword);
    res.setHeader('Set-Cookie', this.config.cookie('', true));
  }
}
