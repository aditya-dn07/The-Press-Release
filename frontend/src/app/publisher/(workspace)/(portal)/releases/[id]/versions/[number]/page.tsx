import RichCopy from "@/components/RichCopy";
import type {Draft} from "@/lib/releases";
import { releaseData } from '@/lib/client-release-server';
import {serverApiHeaders,serverApiSignal} from '@/lib/server-api-headers';
import {cookies} from 'next/headers';
import {notFound,redirect} from 'next/navigation';
import Link from 'next/link';
import {apiOrigin} from '@/lib/public-api';
import ArticleContent from '@/components/ArticleContent';
export default async function Page({params}:{params:Promise<{id:string;number:string}>}){
  const {id:key,number}=await params;
  if(!/^\d+$/.test(number))notFound();
  const {id,slug}=await releaseData(key,'/versions/'+number);
  const res=await fetch(apiOrigin()+'/client/releases/'+id+'/versions/'+number,{headers:await serverApiHeaders('GET','/client/releases/'+id+'/versions/'+number,{cookie:(await cookies()).toString()}),cache:'no-store',signal:serverApiSignal()});
  if(res.status===401)redirect('/publisher/login?returnTo=/publisher/releases');if(res.status===404)notFound();if(!res.ok)throw Error('Submitted version unavailable');
  const v=await res.json() as {number:number;submittedAt:string;snapshot:{content:{title:string;summary:string;body:string;bodyRich?:Draft["bodyRich"]};boilerplate?:string;boilerplateRich?:Draft["boilerplateRich"];media?:{videoUrl?:string;images:{assetId:string;publicId:string;width?:number;height?:number;altText:string;caption:string;credit:string;hero:boolean;position:number}[]}}};
  const images=(v.snapshot.media?.images??[]).map(m=>({...m,variants:{hero:{url:'/api/client/media/'+m.assetId+'/hero',width:m.width??1200,height:m.height??800}}}));
  return <section><p><Link href={'/publisher/releases/'+slug}>Back to release history</Link></p><h2>Submitted version {v.number}</h2><p className="notice">Immutable submission. This historical copy is private.</p><h3>{v.snapshot.content.title}</h3><ArticleContent title={v.snapshot.content.title} summary={v.snapshot.content.summary} body={v.snapshot.content.body} bodyRich={v.snapshot.content.bodyRich} media={{images,videoUrl:v.snapshot.media?.videoUrl??null}}/>
    <RichCopy profile="light" text={v.snapshot.boilerplate??""} rich={v.snapshot.boilerplateRich}/></section>;
}
