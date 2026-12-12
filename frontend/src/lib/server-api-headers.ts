import 'server-only';
import { headers } from 'next/headers';
import { gatewayHeaders, hostedClientAddress } from './hosted-gateway';

// Leave five seconds for rendering inside the 60-second hosted function budget.
// Render Free may need around 50 seconds to resume after inactivity.
export function serverApiSignal(localTimeout = 8000) {
  return AbortSignal.timeout(process.env.VERCEL === '1' ? 55000 : localTimeout);
}

export async function serverApiHeaders(method: string, path: string, initial?: HeadersInit) {
  const result = new Headers(initial);
  if (process.env.VERCEL === '1') {
    const client = hostedClientAddress(await headers());
    if (!client) throw new Error('Gateway unavailable');
    for (const [name, value] of Object.entries(gatewayHeaders(method, path, client))) result.set(name, value);
  }
  return result;
}
