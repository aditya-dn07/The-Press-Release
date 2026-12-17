import MediaLibrary from "@/components/MediaLibrary";
import {notFound} from 'next/navigation';
import {Reports,Audience} from '@/components/Operations';
import ContentDesk from '@/components/ContentDesk';
import Packages from '@/components/Packages';
import {pages} from '@/lib/content';
import Curation from '@/components/Curation';
import AdminPanel from '@/components/AdminPanel';
import {staffRead} from '@/lib/staff-server';
export default async function Page({params,searchParams}:{params:Promise<{section:string}>;searchParams:Promise<Record<string,string|string[]|undefined>>}){
  const {section}=await params;
  if(!['media','reports','subscribers','inbox','pages','settings','packages','curation','organisations','taxonomy','guidelines','readers','staff','audit'].includes(section))notFound();
  const c=await staffRead<{administrator:boolean;userId:string}>('context');if(!c.administrator)notFound();
  if(section==="media")return <MediaLibrary initial={await staffRead("media")}/>;
  if(section==="guidelines")return <MediaLibrary initial={await staffRead("media")}><AdminPanel section={section} currentUserId={c.userId}/></MediaLibrary>;
  if(section==='curation')return <Curation initial={await staffRead('curation')}/>;
  const query=await searchParams,filters=new URLSearchParams();
  if(section==='reports')return <Reports initial={await staffRead('reports')}/>;
  if(section==='subscribers')return <Audience/>;
  if(section==='inbox'&&process.env.ADMIN_CONTACT_INBOX==='true')return <Audience inbox/>;
  if(section==='inbox')notFound();
  if(section==='audit')for(const key of ['actor','action','object','from','to'])if(query[key]&&typeof query[key]==='string')filters.set(key,query[key]);
  if(section==='packages')return <Packages initial={await staffRead('packages')}/>;
  if(section==='pages'||section==='settings'){
    const key=section==='settings'?'settings':typeof query.page==='string'&&Object.hasOwn(pages,query.page)?query.page as keyof typeof pages:'how-it-works';
    const desk=<ContentDesk key={key} name={key} initial={await staffRead('pages/'+key)}/>;
    return key==='settings'?desk:<MediaLibrary key={key} initial={await staffRead("media")}>{desk}</MediaLibrary>;
  }
  if(section==='organisations')for(const key of ['status','q'])if(query[key]&&typeof query[key]==='string')filters.set(key,query[key]);
  return <AdminPanel directory={process.env.ADMIN_ACCOUNT_DIRECTORY==='true'} initialQuery={filters.toString()} key={section+filters.toString()} section={section} currentUserId={c.userId}/>;
}
