import {serverApiHeaders} from '@/lib/server-api-headers';
import {cookies} from 'next/headers';
import {redirect} from 'next/navigation';
import {apiOrigin} from '@/lib/public-api';
import StaffAccessPage from '@/components/StaffAccessPage';
import StaffMfa from '@/components/StaffMfa';
export const metadata={title:'Staff security',robots:{index:false,follow:false}};
export default async function Page(){
  const res=await fetch(apiOrigin()+'/me',{headers:await serverApiHeaders('GET','/me',{cookie:(await cookies()).toString()}),cache:'no-store'});if(res.status===401)redirect('/admin/login?returnTo=/admin');
  if(res.ok&&(await res.json()).session?.passwordOnlyAdmin)redirect('/admin');
  return <StaffAccessPage title="Staff security" description="Complete verification to open your publishing workspace."><StaffMfa/></StaffAccessPage>;
}
