import MediaLibrary from "@/components/MediaLibrary";
import {notFound} from 'next/navigation';
import {Reports,Audience} from '@/components/Operations';
import ContentDesk from '@/components/ContentDesk';
import Packages from '@/components/Packages';
import {pages} from '@/lib/content';
import Curation from '@/components/Curation';
import AdminPanel, { type PanelData } from '@/components/AdminPanel';
import type { Library } from '@/lib/cms-media';
import type { Copy, Site, Revision } from '@/lib/content';
import {initialAdminPanel, staffRead} from '@/lib/staff-server';
export default async function Page({params,searchParams}:{params:Promise<{section:string}>;searchParams:Promise<Record<string,string|string[]|undefined>>}){
  const {section}=await params;
  if(!['media','reports','subscribers','inbox','pages','settings','packages','curation','organisations','taxonomy','guidelines','readers','staff','audit'].includes(section))notFound();
  if(section==='media')return <MediaLibrary initial={await staffRead('media',true)}/>;
  if(section==='curation')return <Curation initial={await staffRead('curation',true)}/>;
  if(section==='reports')return <Reports initial={await staffRead('reports',true)}/>;
  if(section==='packages')return <Packages initial={await staffRead('packages',true)}/>;
  const query=await searchParams;
  if(section==='pages'||section==='settings'){
    const key=section==='settings'?'settings':typeof query.page==='string'&&Object.hasOwn(pages,query.page)?query.page as keyof typeof pages:'how-it-works';
    const [copy,library]=await Promise.all([
      staffRead<Revision<Copy|Site>>('pages/'+key,true),
      key==='settings'?null:staffRead<Library>('media',true),
    ]);
    const desk=<ContentDesk key={key} name={key} initial={copy}/>;
    return library?<MediaLibrary key={key} initial={library}>{desk}</MediaLibrary>:desk;
  }
  const filters=new URLSearchParams();
  const keys=section==='audit'?['actor','action','object','from','to']:section==='organisations'?['status','q']:[];
  for(const key of keys)if(typeof query[key]==='string'&&query[key])filters.set(key,query[key]);
  const suffix=['audit','organisations'].includes(section)?'?page=1'+(filters.size?'&'+filters:''):'';
  const panelSection=['staff','organisations','audit','readers','taxonomy','guidelines'].includes(section);
  const [c,initial,library]=await Promise.all([
    staffRead<{administrator:boolean;userId:string}>('context'),
    panelSection?initialAdminPanel<PanelData>(section+suffix):undefined,
    section==='guidelines'?staffRead<Library>('media',true):null,
  ]);
  if(!c.administrator)notFound();
  if(section==='subscribers')return <Audience/>;
  if(section==='inbox'&&process.env.ADMIN_CONTACT_INBOX==='true')return <Audience inbox/>;
  if(section==='inbox')notFound();
  const panel=<AdminPanel initial={initial} directory={process.env.ADMIN_ACCOUNT_DIRECTORY==='true'} initialQuery={filters.toString()} key={section+filters.toString()} section={section} currentUserId={c.userId}/>;
  return library?<MediaLibrary initial={library}>{panel}</MediaLibrary>:panel;
}
