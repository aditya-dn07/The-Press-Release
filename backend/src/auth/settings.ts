import { Injectable } from '@nestjs/common';
import { z } from 'zod';

const settings = z.object({
  AUTH_SECRET: z.string().min(32).max(512).refine(s => new Set(s).size >= 12 && !/replace|placeholder|example/i.test(s)),
  MFA_ENCRYPTION_KEY: z.string().regex(/^[A-Za-z0-9_-]{43}$/).optional(),
  MAIL_TRANSPORT: z.enum(['test', 'local-outbox', 'resend', 'brevo', 'disabled']),
  RESEND_API_KEY: z.string().optional(),
  BREVO_API_KEY: z.string().optional(),
  MAIL_FROM: z.string().optional(),
  ADMIN_ENV_ENABLED: z.enum(['true', 'false']).default('false'),
  ADMIN_REQUIRE_MFA: z.enum(['true', 'false']).default('true'),
  ADMIN_EMAIL: z.string().trim().toLowerCase().optional(),
  ADMIN_ACCOUNT_EMAIL: z.string().trim().toLowerCase().optional(),
  GATEWAY_SECRET: z.string().optional(),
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
  if (env.NODE_ENV === 'production' && !['resend', 'brevo', 'disabled'].includes(cfg.MAIL_TRANSPORT)) throw new Error('Test mail transport forbidden in production');
  if (cfg.MAIL_TRANSPORT === 'resend' && (!/^re_[A-Za-z0-9_-]{20,}$/.test(cfg.RESEND_API_KEY ?? '') ||
      !z.email().safeParse(cfg.MAIL_FROM).success || /[\r\n]/.test(cfg.MAIL_FROM ?? '')))
    throw new Error('Invalid Resend configuration: RESEND_API_KEY and verified MAIL_FROM required');
  if (cfg.MAIL_TRANSPORT === 'brevo' && (!cfg.BREVO_API_KEY || cfg.BREVO_API_KEY.length < 32 ||
      /\s/.test(cfg.BREVO_API_KEY) || !z.email().safeParse(cfg.MAIL_FROM).success || /[\r\n]/.test(cfg.MAIL_FROM ?? '')))
    throw new Error('Invalid Brevo configuration: BREVO_API_KEY and verified MAIL_FROM required');
  if (env.NODE_ENV === 'production' && (!/^[A-Za-z0-9_-]{43}$/.test(cfg.GATEWAY_SECRET ?? '') ||
      new Set(cfg.GATEWAY_SECRET).size < 12 || cfg.GATEWAY_SECRET === cfg.AUTH_SECRET || cfg.GATEWAY_SECRET === key))
    throw new Error('Invalid GATEWAY_SECRET: independent 32-byte base64url key required');
  return { ...cfg, MFA_ENCRYPTION_KEY: key };
}

@Injectable()
export class AuthSettings {
  readonly values = authSettings(process.env);

  get ownerLogin() {
    const { ADMIN_ENV_ENABLED, ADMIN_EMAIL, ADMIN_ACCOUNT_EMAIL } = this.values;
    if (ADMIN_ENV_ENABLED !== 'true' || !ADMIN_EMAIL || !ADMIN_ACCOUNT_EMAIL || ADMIN_ACCOUNT_EMAIL === ADMIN_EMAIL) return null;
    return { login: ADMIN_EMAIL, account: ADMIN_ACCOUNT_EMAIL };
  }

  cookie(value: string, clear = false) {
    const c = this.values;
    return [c.COOKIE_NAME + '=' + value, 'Path=' + c.COOKIE_PATH, 'HttpOnly',
      'SameSite=' + c.COOKIE_SAMESITE, 'Max-Age=' + (clear ? 0 : c.COOKIE_LIFETIME_SECONDS),
      c.COOKIE_SECURE === 'true' && 'Secure', c.COOKIE_DOMAIN && 'Domain=' + c.COOKIE_DOMAIN].filter(Boolean).join('; ');
  }
}
