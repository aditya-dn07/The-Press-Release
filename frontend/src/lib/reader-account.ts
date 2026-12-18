import 'server-only';
import { cache } from 'react';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { apiOrigin, PublicApiError } from './public-api';
import { fetchServerRead, serverApiHeaders, serverApiSignal } from './server-api-headers';
import {retryAfterMs} from './retry-after';

export const readReaderAccount = cache(async (path: string) => {
  const response=await fetchServerRead(apiOrigin()+path,{
    headers:await serverApiHeaders('GET',path,{cookie:(await cookies()).toString()}),
    cache:'no-store',redirect:'error',signal:serverApiSignal(),
  });
  if(response.status===429){
    await response.body?.cancel().catch(()=>{});
    throw new PublicApiError(429,retryAfterMs(response.headers.get('retry-after')));
  }
  return response;
});

export async function accountData<T>(path: string, destination: string): Promise<T> {
  const response = await readReaderAccount(path);
  if (response.status === 401) redirect('/login?returnTo=' + encodeURIComponent(destination));
  if (!response.ok) throw new Error('Account temporarily unavailable');
  return response.clone().json();
}
