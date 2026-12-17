import { releaseData } from '@/lib/client-release-server';
import {serverApiHeaders} from '@/lib/server-api-headers';
import {cookies} from 'next/headers';
import {notFound,redirect} from 'next/navigation';
import Link from 'next/link';
import {apiOrigin} from '@/lib/public-api';
import ArticleContent from '@/components/ArticleContent';
export default async function Page({params}:{params:Promise<{id:string;number:string}>}){
  const {id:key,number}=await params;
  if(!/^\d+$/.test(number))notFound();
  const {id,slug}=await releaseData(key,'/versions/'+number);
  const res=await fetch(apiOrigin()+'/client/releases/'+id+'/versions/'+number,{headers:await serverApiHeaders('GET','/client/releases/'+id+'/versions/'+number,{cookie:(await cookies()).toString()}),cache:'no-store'});
  if(res.status===401)redirect('/publisher/login?returnTo=/publisher/releases');if(res.status===404)notFound();if(!res.ok)throw Error('Submitted version unavailable');
  const v=await res.json() as {number:number;submittedAt:string;snapshot:{content:{title:string;summary:string;body:string};boilerplate?:string;media?:{images:{assetId:string;altText:string;caption:string;credit:string}[]}}};
  return <section><p><Link href={'/publisher/releases/'+slug}>Back to release history</Link></p><h2>Submitted version {v.number}</h2><p className="notice">Immutable submission. This historical copy is private.</p><h3>{v.snapshot.content.title}</h3><ArticleContent title={v.snapshot.content.title} summary={v.snapshot.content.summary} body={v.snapshot.content.body}/>{v.snapshot.media?.images.map(m=><figure key={m.assetId}><a href={'/api/client/media/'+m.assetId+'/hero'}>View submitted image: {m.altText}</a><figcaption>{m.caption} · {m.credit}</figcaption></figure>)}<p className="plain-copy">{v.snapshot.boilerplate}</p></section>;
}
