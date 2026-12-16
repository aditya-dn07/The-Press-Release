import 'server-only';
import {cookies} from 'next/headers';
import {redirect,notFound} from 'next/navigation';
import {apiOrigin} from './public-api';
import {serverApiHeaders} from './server-api-headers';
export async function staffRead<T>(path:string):Promise<T>{
  const res=await fetch(apiOrigin()+'/admin/'+path,{headers:await serverApiHeaders('GET','/admin/'+path,{cookie:(await cookies()).toString()}),cache:'no-store'});
  if(res.status===401)redirect('/admin/login?returnTo=/admin');
  if(res.status===403)redirect('/staff/mfa');
  if(res.status===404)notFound();
  if(!res.ok)throw Error('Staff service unavailable');
  return res.json();
}
