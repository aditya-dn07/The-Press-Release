import 'server-only';
import { cache } from 'react';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { apiOrigin } from './public-api';
import { serverApiHeaders, serverApiSignal } from './server-api-headers';

export const readReaderAccount = cache(async (path: string) => fetch(apiOrigin() + path, {
  headers: await serverApiHeaders('GET', path, { cookie: (await cookies()).toString() }),
  cache: 'no-store', redirect: 'error', signal: serverApiSignal(),
}));

export async function accountData<T>(path: string, destination: string): Promise<T> {
  const response = await readReaderAccount(path);
  if (response.status === 401) redirect('/login?returnTo=' + encodeURIComponent(destination));
  if (!response.ok) throw new Error('Account temporarily unavailable');
  return response.clone().json();
}
