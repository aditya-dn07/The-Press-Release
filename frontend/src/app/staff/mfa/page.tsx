import {serverApiHeaders} from '@/lib/server-api-headers';
import {cookies} from 'next/headers';
import {redirect} from 'next/navigation';
import {apiOrigin} from '@/lib/public-api';
import PublicPage from '@/components/PublicPage';
import StaffMfa from '@/components/StaffMfa';
export const metadata={title:'Staff security',robots:{index:false,follow:false}};
export default async function Page(){
  const res=await fetch(apiOrigin()+'/me',{headers:await serverApiHeaders('GET','/me',{cookie:(await cookies()).toString()}),cache:'no-store'});if(res.status===401)redirect('/login?returnTo=/admin');
  return <PublicPage title="Staff security"><StaffMfa/></PublicPage>;
}
