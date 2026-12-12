import { createHmac, timingSafeEqual } from 'node:crypto';
import { isIP } from 'node:net';

export function hostedClientAddress(headers: Headers) {
  if (process.env.VERCEL !== '1') return null;
  // Vercel overwrites this header at its edge; generic x-forwarded-for is never trusted.
  const ip = headers.get('x-vercel-forwarded-for');
  return ip && isIP(ip) ? ip : null;
}
export function gatewayHeaders(method: string, path: string, ip: string) {
  const secret = process.env.GATEWAY_SECRET;
  if (!secret || !/^[A-Za-z0-9_-]{43}$/.test(secret) || !isIP(ip)) throw new Error('Gateway unavailable');
  const timestamp = String(Date.now());
  const body = [ip, timestamp, method, path].join('\n');
  return { 'x-tpr-client-address': ip, 'x-tpr-client-time': timestamp,
    'x-tpr-client-signature': createHmac('sha256', Buffer.from(secret, 'base64url')).update(body).digest('hex') };
}
export function ticketSignature(ticket: string, client: string) {
  const secret = process.env.GATEWAY_SECRET;
  if (!secret || !/^[A-Za-z0-9_-]{43}$/.test(secret)) throw new Error('Gateway unavailable');
  return createHmac('sha256', Buffer.from(secret, 'base64url')).update('preview-render\n' + ticket + '\n' + client).digest('hex');
}
export function hostedTicket(headers: Headers) {
  const ticket = headers.get('x-preview-hosted-ticket'), client = headers.get('x-preview-client-address'),
    signature = headers.get('x-preview-render-signature');
  if (!ticket || !/^[A-Za-z0-9_-]{43}$/.test(ticket) || !client || !isIP(client) || !signature || !/^[a-f0-9]{64}$/.test(signature)) return null;
  const expected = ticketSignature(ticket, client);
  return timingSafeEqual(Buffer.from(signature, 'hex'), Buffer.from(expected, 'hex')) ? { ticket, client } : null;
}
