import {serverApiHeaders,serverApiSignal} from '@/lib/server-api-headers';
import {cookies,headers} from 'next/headers';
import {redirect} from 'next/navigation';
import {apiOrigin} from '@/lib/public-api';
import StaffAccessPage from '@/components/StaffAccessPage';
import StaffMfa from '@/components/StaffMfa';
import {mfaFormHeader,openMfaForm} from '@/lib/mfa-form-state';
export const metadata={title:'Staff security',robots:{index:false,follow:false}};
export default async function Page({searchParams}:{searchParams:Promise<{returnTo?:string;result?:string}>}){
  const res=await fetch(apiOrigin()+'/me',{headers:await serverApiHeaders('GET','/me',{cookie:(await cookies()).toString()}),cache:'no-store',signal:serverApiSignal()});if(res.status===401)redirect('/admin/login?returnTo=/admin');
  if(!res.ok)throw Error('Staff account temporarily unavailable');
  const {session,csrfToken}=await res.json();
  if(session?.passwordOnlyAdmin)redirect('/admin');
  const {returnTo,result}=await searchParams;
  const ticket=(await headers()).get(mfaFormHeader);
  const initial=openMfaForm(ticket,csrfToken);
  return <StaffAccessPage title="Staff security" description="Complete verification to open your publishing workspace."><StaffMfa target={typeof returnTo==='string'?returnTo:'/admin'} csrf={csrfToken} initial={initial} setup={initial.uri&&ticket?ticket:undefined} result={result}/></StaffAccessPage>;
}
