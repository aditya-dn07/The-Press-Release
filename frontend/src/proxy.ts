import { NextResponse, type NextRequest } from 'next/server';
import { apiOrigin } from '@/lib/public-api';
import { gatewayHeaders, hostedClientAddress, hostedTicket, ticketSignature } from '@/lib/hosted-gateway';

const privacy = { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow',
  'Referrer-Policy': 'no-referrer', 'X-Content-Type-Options': 'nosniff' };
const missing = { code: 'not_found', message: 'Resource unavailable' };
const privateJson = { ...privacy, 'Content-Security-Policy': "default-src 'none'; sandbox" };

/** Native Vercel entry: no shared globals, raw route params, or serialized capabilities. */
export async function proxy(request: NextRequest) {
  if (process.env.VERCEL !== '1') return NextResponse.next();
  const path = request.nextUrl.pathname, lower = path.toLowerCase().replace(/^[/]+/, '/');
  const page = lower.startsWith('/preview'), media = lower.startsWith('/api/preview');
  if (!page && !media) return NextResponse.next();
  const valid = page ? /^\/preview\/[A-Za-z0-9_-]{43}$/.test(path)
    : /^\/api\/preview\/[A-Za-z0-9_-]{43}\/media\/[A-Za-z0-9_-]{22,86}\/(thumb|hero|social)$/.test(path);
  if (!valid || request.method !== 'GET' || request.nextUrl.search)
    return NextResponse.json(missing, { status: 404, headers: privateJson });
  const client = hostedClientAddress(request.headers);
  if (!client) return NextResponse.json(missing, { status: 404, headers: privateJson });
  try {
    // A native rewrite can re-enter Proxy. Only our signed, client-bound render
    // ticket may continue; the backend still consumes it once within 30 seconds.
    const render = hostedTicket(request.headers);
    if (page && render?.client === client && path === '/preview/' + render.ticket) {
      const response = NextResponse.next();
      for (const [name, value] of Object.entries(privacy)) response.headers.set(name, value);
      return response;
    }
    const backendPath = media ? path.slice(4) : path + '/ticket';
    const result = await fetch(apiOrigin() + backendPath, { cache: 'no-store', redirect: 'error',
      headers: gatewayHeaders('GET', backendPath, client), signal: AbortSignal.timeout(8000) });
    const headers = new Headers(privateJson);
    if (result.headers.has('retry-after')) headers.set('Retry-After', result.headers.get('retry-after')!);
    if (!result.ok) return NextResponse.json(result.status === 429
      ? { code: 'rate_limited', message: 'Too many requests' } : missing,
    { status: result.status === 429 ? 429 : 404, headers });
    if (media) {
      for (const key of ['content-type', 'content-disposition']) {
        const value = result.headers.get(key); if (value) headers.set(key, value);
      }
      headers.set('Content-Security-Policy', "default-src 'none'; sandbox");
      return new NextResponse(result.body, { headers });
    }
    const data = await result.json() as { ticket: string };
    if (!/^[A-Za-z0-9_-]{43}$/.test(data.ticket)) throw new Error('Preview unavailable');
    const forwarded = new Headers(request.headers);
    for (const name of ['x-preview-client-address', 'x-preview-entry-signature', 'x-preview-ticket',
      'x-preview-hosted-ticket', 'x-preview-render-signature']) forwarded.delete(name);
    forwarded.set('x-preview-hosted-ticket', data.ticket);
    forwarded.set('x-preview-client-address', client);
    forwarded.set('x-preview-render-signature', ticketSignature(data.ticket, client));
    const destination = request.nextUrl.clone();
    destination.pathname = '/preview/' + data.ticket;
    const response = NextResponse.rewrite(destination, { request: { headers: forwarded } });
    for (const [name, value] of Object.entries(privacy)) response.headers.set(name, value);
    return response;
  } catch {
    return NextResponse.json({ code: 'unavailable', message: 'Service unavailable' }, { status: 503, headers: privateJson });
  }
}
export const config = { matcher: '/((?!_next/static|_next/image|favicon.ico).*)' };
