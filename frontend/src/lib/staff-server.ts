import 'server-only';
import {cache} from 'react';
import {cookies} from 'next/headers';
import {redirect,notFound} from 'next/navigation';
import {apiOrigin} from './public-api';
import {fetchServerRead,serverApiHeaders,serverApiSignal} from './server-api-headers';
import {retryAfterMs} from './retry-after';

export class StaffReadError extends Error {
  constructor(readonly status: number, readonly retryAfter?: number) {super('Staff service temporarily unavailable');}
}

// Only share identical reads within one server render. Never cache staff data across users.
const readStaff = cache(async (path: string) => {
  const endpoint = '/admin/' + path;
  const cookie = (await cookies()).toString();
  const signal = serverApiSignal();
  // Let the first request wake the host. Retry only when the transport or host
  // actually fails, using the same deadline for both attempts.
  for (let attempt = 0; attempt < 2 && !signal.aborted; attempt++) {
    try {
      const res = await fetchServerRead(apiOrigin() + endpoint, {
        headers: await serverApiHeaders('GET', endpoint, {cookie}), cache:'no-store', redirect:'error', signal,
      });
      if (res.ok) return {status: res.status, data: await res.json() as unknown};
      const delay = retryAfterMs(res.headers.get('retry-after'));
      await res.body?.cancel().catch(() => {});
      if (![502,503,504].includes(res.status) || attempt || delay !== undefined)
        return {status: res.status, data: null, retryAfter: delay};
    } catch (error) {
      if (!(error instanceof TypeError || error instanceof DOMException)) throw error;
    }
  }
  throw new StaffReadError(503);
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
  if (result.status >= 400) throw new StaffReadError(result.status, result.retryAfter);
  return result.data as T;
}
