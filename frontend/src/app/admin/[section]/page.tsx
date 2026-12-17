import {notFound} from 'next/navigation';
import Curation from '@/components/Curation';
import AdminPanel from '@/components/AdminPanel';
import {staffRead} from '@/lib/staff-server';
export default async function Page({params,searchParams}:{params:Promise<{section:string}>;searchParams:Promise<Record<string,string|string[]|undefined>>}){
  const {section}=await params;
  if(!['curation','organisations','taxonomy','guidelines','readers','staff','audit'].includes(section))notFound();
  const c=await staffRead<{administrator:boolean;userId:string}>('context');if(!c.administrator)notFound();
  if(section==='curation')return <Curation initial={await staffRead('curation')}/>;
  const query=await searchParams,filters=new URLSearchParams();
  if(section==='organisations')for(const key of ['status','q'])if(query[key]&&typeof query[key]==='string')filters.set(key,query[key]);
  return <AdminPanel directory={process.env.ADMIN_ACCOUNT_DIRECTORY==='true'} initialQuery={filters.toString()} key={section+filters.toString()} section={section} currentUserId={c.userId}/>;
}
