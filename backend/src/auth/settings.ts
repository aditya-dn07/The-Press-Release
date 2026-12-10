import { Injectable } from '@nestjs/common';
import { z } from 'zod';

const settings = z.object({
  AUTH_SECRET: z.string().min(32).max(512).refine(s => new Set(s).size >= 12 && !/replace|placeholder|example/i.test(s)),
  MFA_ENCRYPTION_KEY: z.string().regex(/^[A-Za-z0-9_-]{43}$/).optional(),
  MAIL_TRANSPORT: z.enum(['test', 'local-outbox']),
  COOKIE_SECURE: z.enum(['true', 'false']),
  COOKIE_HTTP_ONLY: z.literal('true').default('true'),
  COOKIE_SAMESITE: z.enum(['Strict', 'Lax', 'None']).default('Lax'),
  COOKIE_NAME: z.string().regex(/^[A-Za-z][A-Za-z0-9_-]{0,63}$/).default('press_session'),
  COOKIE_PATH: z.string().regex(/^\/[A-Za-z0-9_/-]*$/).default('/'),
  COOKIE_DOMAIN: z.string().regex(/^(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)*[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/i).optional(),
  COOKIE_LIFETIME_SECONDS: z.coerce.number().int().min(60).max(2592000).default(86400),
  // Technical validation bounds, not invitation policy. Owner default: seven days.
  FRESH_MFA_SECONDS: z.coerce.number().int().min(1).max(86400).default(600),
  INVITATION_TTL_SECONDS: z.coerce.number().int().min(60).max(2592000).default(604800),
});

export function authSettings(env: NodeJS.ProcessEnv) {
  const parsed = settings.safeParse(env);
  if (!parsed.success) throw new Error('Invalid auth configuration: ' + parsed.error.issues.map(i => i.path[0]).join(', '));
  const cfg = parsed.data;
  if ((env.NODE_ENV === 'production' || cfg.COOKIE_SAMESITE === 'None') && cfg.COOKIE_SECURE !== 'true')
    throw new Error('Secure cookies required');
  const key = cfg.MFA_ENCRYPTION_KEY;
  if (!key || Buffer.from(key, 'base64url').length !== 32 || Buffer.from(key, 'base64url').toString('base64url') !== key ||
      new Set(key).size < 12 || key === cfg.AUTH_SECRET || Buffer.from(key, 'base64url').equals(Buffer.from(cfg.AUTH_SECRET)))
    throw new Error('Invalid MFA_ENCRYPTION_KEY: independent 32-byte base64url key required');
  if (env.NODE_ENV === 'production') throw new Error('Test mail transport forbidden in production');
  return { ...cfg, MFA_ENCRYPTION_KEY: key };
}

@Injectable()
export class AuthSettings {
  readonly values = authSettings(process.env);

  cookie(value: string, clear = false) {
    const c = this.values;
    return [c.COOKIE_NAME + '=' + value, 'Path=' + c.COOKIE_PATH, 'HttpOnly',
      'SameSite=' + c.COOKIE_SAMESITE, 'Max-Age=' + (clear ? 0 : c.COOKIE_LIFETIME_SECONDS),
      c.COOKIE_SECURE === 'true' && 'Secure', c.COOKIE_DOMAIN && 'Domain=' + c.COOKIE_DOMAIN].filter(Boolean).join('; ');
  }
}
