import { Injectable, type OnApplicationShutdown } from '@nestjs/common';
import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes } from 'node:crypto';
import { Redis } from 'ioredis';
import { readConfig } from '../config.js';

/** Thirty-second, encrypted, single-use handoff for serverless rendering. */
@Injectable()
export class PreviewTickets implements OnApplicationShutdown {
  private redis?: Redis;
  private client() {
    if (!this.redis) {
      const url = readConfig(process.env).redisUrl;
      if (!url) throw new Error('Preview handoff unavailable');
      this.redis = new Redis(url.href, { lazyConnect: true,
        connectTimeout: 2000, commandTimeout: 2500, retryStrategy: () => null, maxRetriesPerRequest: 1 });
      this.redis.on('error', () => undefined);
    }
    return this.redis;
  }
  private key() {
    const secret = process.env.GATEWAY_SECRET;
    if (!secret || !/^[A-Za-z0-9_-]{43}$/.test(secret)) throw new Error('Preview gateway unavailable');
    return createHmac('sha256', Buffer.from(secret, 'base64url')).update('tpr:preview-ticket:v1').digest();
  }
  private name(ticket: string) {
    const db = new URL(readConfig(process.env).databaseUrl);
    const scope = createHash('sha256').update(db.hostname + ':' + db.port + db.pathname).digest('hex').slice(0, 16);
    return 'tpr-preview:' + scope + ':' + createHash('sha256').update(ticket).digest('hex');
  }
  async put(data: unknown, client: string) {
    const ticket = randomBytes(32).toString('base64url'), iv = randomBytes(12);
    const cipher = createCipheriv('aes-256-gcm', this.key(), iv);
    const ciphertext = Buffer.concat([cipher.update(JSON.stringify({ data, client, expiresAt: Date.now() + 30000 })), cipher.final()]);
    const sealed = Buffer.concat([iv, cipher.getAuthTag(), ciphertext]).toString('base64url');
    if (await this.client().set(this.name(ticket), sealed, 'EX', 30, 'NX') !== 'OK') throw new Error('Preview handoff unavailable');
    return ticket;
  }
  async take(ticket: string, client: string): Promise<unknown | null> {
    if (!/^[A-Za-z0-9_-]{43}$/.test(ticket)) return null;
    const value = await this.client().getdel(this.name(ticket));
    if (!value) return null;
    try {
      const sealed = Buffer.from(value, 'base64url');
      const cipher = createDecipheriv('aes-256-gcm', this.key(), sealed.subarray(0, 12));
      cipher.setAuthTag(sealed.subarray(12, 28));
      const payload = JSON.parse(Buffer.concat([cipher.update(sealed.subarray(28)), cipher.final()]).toString('utf8')) as { data: unknown; client: string; expiresAt: number };
      return payload.client === client && payload.expiresAt > Date.now() ? payload.data : null;
    } catch { return null; }
  }
  onApplicationShutdown() { this.redis?.disconnect(); }
}
