import "server-only";
import {connection} from 'next/server';
import {defaults,type Site} from './content';
export async function identity(){
  await connection();
  return entryApi<{value:Site|null}>('pages/settings')
    .then(({value})=>value??defaults)
    .catch(()=>({...defaults,index:false}));
}
import type { Metadata } from "next";
import {entryApi,parameters,publicApiUnavailable,PublicApiError,type Query} from "./public-api";

export function siteUrl(path: string) {
  const site=new URL(process.env.SITE_URL??"http://localhost:3000");
  if (!["http:","https:"].includes(site.protocol) || site.username || site.password || site.pathname!=="/" || site.search || site.hash) throw Error("Invalid SITE_URL");
  return site.origin+path;
}
export function meta(path:string,title:string,description:string,noindex=false,article=false,site=defaults):Metadata {
  const canonical=siteUrl(path);
  return {title,description,alternates:{canonical},robots:noindex||!site.index?{index:false,follow:false}:undefined,
    openGraph:{title,description,url:canonical,siteName:site.name,...(site.og?{images:[siteUrl(site.og)]}:{}),locale:"en_NZ",type:article?"article":"website"},
    twitter:{card:site.og?"summary_large_image":"summary",title,description,...(site.og?{images:[siteUrl(site.og)]}:{})}};
}
export async function discoveryMeta(path:string,title:string,description:string,query:Query={}) {
  const p=parameters(query);
  const [edition,site]=await Promise.all([entryApi<{demo:boolean}>("edition").catch(error=>{
    if(publicApiUnavailable(error)||(error instanceof PublicApiError&&error.status===429))return null;
    throw error;
  }),identity()]);
  const selection=["q","topic","tag","industry","region","city","from","to","featured"].filter(k=>p.has(k))
    .map(k=>k==="q" ? "“"+p.get(k)+"”" : k+" "+p.get(k)).join(", ");
  const pageTitle=[title,selection,p.has("page")?"Continued results":""].filter(Boolean).join(" · ");
  return meta(path+(p.size?"?"+p:""),pageTitle,selection?description+" Filters: "+selection+".":description,edition?.demo??true,false,site);
}
