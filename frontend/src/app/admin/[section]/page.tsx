import {notFound} from 'next/navigation';
import ContentDesk from '@/components/ContentDesk';
import Packages from '@/components/Packages';
import {pages} from '@/lib/content';
import Curation from '@/components/Curation';
import AdminPanel from '@/components/AdminPanel';
import {staffRead} from '@/lib/staff-server';
export default async function Page({params,searchParams}:{params:Promise<{section:string}>;searchParams:Promise<Record<string,string|string[]|undefined>>}){
  const {section}=await params;
  if(!['pages','settings','packages','curation','organisations','taxonomy','guidelines','readers','staff','audit'].includes(section))notFound();
  const c=await staffRead<{administrator:boolean;userId:string}>('context');if(!c.administrator)notFound();
  if(section==='curation')return <Curation initial={await staffRead('curation')}/>;
  const query=await searchParams,filters=new URLSearchParams();
  if(section==='packages')return <Packages initial={await staffRead('packages')}/>;
  if(section==='pages'||section==='settings'){
    const key=section==='settings'?'settings':typeof query.page==='string'&&Object.hasOwn(pages,query.page)?query.page as keyof typeof pages:'how-it-works';
    return <ContentDesk key={key} name={key} initial={await staffRead('pages/'+key)}/>;
  }
  if(section==='organisations')for(const key of ['status','q'])if(query[key]&&typeof query[key]==='string')filters.set(key,query[key]);
  return <AdminPanel directory={process.env.ADMIN_ACCOUNT_DIRECTORY==='true'} initialQuery={filters.toString()} key={section+filters.toString()} section={section} currentUserId={c.userId}/>;
}
