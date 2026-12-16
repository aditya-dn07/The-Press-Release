import { URL } from 'node:url';
import { z } from 'zod';

function required(env: NodeJS.ProcessEnv, key: string): string {
  const value = env[key];
  if (!value || value !== value.trim()) throw new Error(`Invalid ${key}`);
  return value;
}

function parseUrl(value: string, key: string): URL {
  try {
    return new URL(value);
  } catch {
    throw new Error(`Invalid ${key}`);
  }
}

export function frontendOrigins(env: NodeJS.ProcessEnv) {
  const primary = required(env, 'FRONTEND_URL');
  const extra = env.FRONTEND_ALLOWED_ORIGINS;
  const values = [primary, ...(extra?.trim() ? extra.split(',').map(value => value.trim()) : [])];
  for (const value of values) {
    const key = value === primary ? 'FRONTEND_URL' : 'FRONTEND_ALLOWED_ORIGINS';
    const url = parseUrl(value, key);
    if (!['http:', 'https:'].includes(url.protocol) || value.includes('*') || url.origin !== value)
      throw new Error(`Invalid ${key}`);
  }
  return [...new Set(values)];
}

export function readConfig(env: NodeJS.ProcessEnv) {
  const nodeEnv = required(env, 'NODE_ENV');
  if (!['development', 'test', 'production'].includes(nodeEnv)) throw new Error('Invalid NODE_ENV');
  const rawPort = required(env, 'PORT');
  const port = Number(rawPort);
  if (!/^\d+$/.test(rawPort) || port < 1 || port > 65535) throw new Error('Invalid PORT');

  const databaseUrl = required(env, 'DATABASE_URL');
  const db = parseUrl(databaseUrl, 'DATABASE_URL');
  if (!['postgres:', 'postgresql:'].includes(db.protocol) || !db.hostname || db.pathname.length < 2) {
    throw new Error('Invalid DATABASE_URL');
  }
  const frontendUrl = required(env, 'FRONTEND_URL');
  const allowedOrigins = frontendOrigins(env);
  const redisEnabled = env.REDIS_ENABLED ?? 'true';
  if (!['true', 'false'].includes(redisEnabled)) throw new Error('Invalid REDIS_ENABLED');
  const redisUrl = redisEnabled === 'true' ? parseUrl(required(env, 'REDIS_URL'), 'REDIS_URL') : undefined;
  if (redisUrl) {
  const localRedis = ['localhost', '127.0.0.1', '[::1]'].includes(redisUrl.hostname);
  if (!['redis:', 'rediss:'].includes(redisUrl.protocol) || !redisUrl.hostname ||
      (nodeEnv !== 'production' && (!localRedis || redisUrl.protocol !== 'redis:' || redisUrl.username || redisUrl.password)) ||
      redisUrl.search || redisUrl.hash || !['', '/', '/0'].includes(redisUrl.pathname) ||
      redisUrl.port === '0') throw new Error('Invalid REDIS_URL');
  }
  const demo = env.SHOW_DEMO_CONTENT ?? 'false';
  if (!['true', 'false'].includes(demo) || (nodeEnv === 'production' && demo === 'true')) throw new Error('Invalid SHOW_DEMO_CONTENT');
  const recipient = z.email().max(254).safeParse(env.CONTACT_RECIPIENT ?? 'operator@example.invalid');
  if (!recipient.success) throw new Error('Invalid CONTACT_RECIPIENT');
  return { nodeEnv, port, databaseUrl, frontendUrl, frontendOrigins: allowedOrigins, redisUrl, showDemo: demo === 'true', contactRecipient: recipient.data };
}
