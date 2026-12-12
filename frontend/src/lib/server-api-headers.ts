import 'server-only';
import { headers } from 'next/headers';
import { gatewayHeaders, hostedClientAddress } from './hosted-gateway';

export async function serverApiHeaders(method: string, path: string, initial?: HeadersInit) {
  const result = new Headers(initial);
  if (process.env.VERCEL === '1') {
    const client = hostedClientAddress(await headers());
    if (!client) throw new Error('Gateway unavailable');
    for (const [name, value] of Object.entries(gatewayHeaders(method, path, client))) result.set(name, value);
  }
  return result;
}
