import {notFound} from 'next/navigation';
import Curation from '@/components/Curation';
import AdminPanel from '@/components/AdminPanel';
import {staffRead} from '@/lib/staff-server';
export default async function Page({params}:{params:Promise<{section:string}>}){
  const {section}=await params;
  if(!['curation','organisations','taxonomy','guidelines','readers','staff','audit'].includes(section))notFound();
  const c=await staffRead<{administrator:boolean;userId:string}>('context');if(!c.administrator)notFound();
  if(section==='curation')return <Curation initial={await staffRead('curation')}/>;
  return <AdminPanel key={section} section={section} currentUserId={c.userId}/>;
}
