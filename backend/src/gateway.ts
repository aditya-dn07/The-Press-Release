import { createHmac, timingSafeEqual } from 'node:crypto';
import { isIP } from 'node:net';
import type { IncomingMessage } from 'node:http';
type PeerRequest = Pick<IncomingMessage, 'headers' | 'socket'> & Partial<Pick<IncomingMessage, 'method' | 'url'>>;
export function signedClientAddress(req: PeerRequest, env = process.env, now = Date.now()) {
  const secret = env.GATEWAY_SECRET, ip = req.headers['x-tpr-client-address'],
    timestamp = req.headers['x-tpr-client-time'], signature = req.headers['x-tpr-client-signature'];
  if (!secret || !/^[A-Za-z0-9_-]{43}$/.test(secret) || typeof ip !== 'string' || !isIP(ip) ||
      typeof timestamp !== 'string' || !/^\d{13}$/.test(timestamp) || Math.abs(now - Number(timestamp)) > 60000 ||
      typeof signature !== 'string' || !/^[a-f0-9]{64}$/.test(signature)) return null;
  const body = [ip, timestamp, req.method ?? 'GET', req.url ?? '/'].join('\n');
  const digest = createHmac('sha256', Buffer.from(secret, 'base64url')).update(body).digest();
  return timingSafeEqual(Buffer.from(signature, 'hex'), digest) ? ip : null;
}
export function trustedClientAddress(req: PeerRequest) {
  return signedClientAddress(req) ?? req.socket.remoteAddress ?? 'unknown';
}
