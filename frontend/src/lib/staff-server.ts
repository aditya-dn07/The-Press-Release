import 'server-only';
import {cache} from 'react';
import {cookies} from 'next/headers';
import {redirect,notFound} from 'next/navigation';
import {apiOrigin} from './public-api';
import {serverApiHeaders,serverApiSignal} from './server-api-headers';
// React cache is scoped to this server render, never shared between users.
const readStaff=cache(async(path:string):Promise<unknown>=>{
  const res=await fetch(apiOrigin()+'/admin/'+path,{headers:await serverApiHeaders('GET','/admin/'+path,{cookie:(await cookies()).toString()}),cache:'no-store',redirect:'error',signal:serverApiSignal()});
  if(res.status===401)redirect('/admin/login?returnTo=/admin');
  if(res.status===403)redirect('/staff/mfa');
  if(res.status===404)notFound();
  if(!res.ok)throw Error('Staff service unavailable');
  return res.json();
});
export async function staffRead<T>(path:string):Promise<T>{return await readStaff(path) as T;}
