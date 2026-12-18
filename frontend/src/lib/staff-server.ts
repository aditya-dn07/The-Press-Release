import 'server-only';
import {cache} from 'react';
import {cookies} from 'next/headers';
import {redirect,notFound} from 'next/navigation';
import {apiOrigin} from './public-api';
import {serverApiHeaders,serverApiSignal} from './server-api-headers';

// Only share identical reads within one server render. Never cache staff data across users.
const readStaff = cache(async (path: string) => {
  const endpoint = '/admin/' + path;
  const cookie = (await cookies()).toString();
  const hosted = process.env.VERCEL === '1';
  // One short attempt catches a stalled connection. Keep the second inside the
  // 60-second function budget even when the API has to wake up.
  for (const timeout of hosted ? [3500, 49000] : [8000]) {
    const headers = await serverApiHeaders('GET', endpoint, {cookie});
    try {
      const res = await fetch(apiOrigin() + endpoint, {
        headers, cache:'no-store', redirect:'error',
        signal: hosted ? AbortSignal.timeout(timeout) : serverApiSignal(),
      });
      if (res.ok) return {status: res.status, data: await res.json() as unknown};
      if (![502,503,504].includes(res.status)) return {status: res.status, data: null};
      await res.body?.cancel();
    } catch (error) {
      if (!(error instanceof TypeError || error instanceof DOMException)) throw error;
    }
  }
  throw Error('Staff service unavailable');
});

// These panels can require a fresh MFA challenge. Only deliver a successful,
// authorised read. Otherwise the panel handles the challenge or validation inline.
export async function initialAdminPanel<T>(path: string): Promise<T | undefined> {
  const [context, result] = await Promise.all([
    staffRead<{administrator:boolean}>('context'), readStaff(path),
  ]);
  if (!context.administrator) notFound();
  if (result.status === 400 || result.status === 403) return undefined;
  return staffResult<T>(result);
}

export async function staffRead<T>(path: string, adminOnly = false): Promise<T> {
  // Each endpoint enforces its own permissions. Resolve the page guard and
  // data together, and check the guard before passing anything to the UI.
  const [context, result] = await Promise.all([
    adminOnly ? staffRead<{administrator:boolean}>('context') : null,
    readStaff(path),
  ]);
  if (context && !context.administrator) notFound();
  return staffResult<T>(result);
}

function staffResult<T>(result: Awaited<ReturnType<typeof readStaff>>): T {
  if (result.status === 401) redirect('/admin/login?returnTo=/admin');
  if (result.status === 403) redirect('/staff/mfa');
  if (result.status === 404) notFound();
  if (result.status >= 400) throw Error('Staff service unavailable');
  return result.data as T;
}
