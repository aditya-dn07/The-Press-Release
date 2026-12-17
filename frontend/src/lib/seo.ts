import "server-only";
import type { Metadata } from "next";
import {api,parameters,type Query} from "./public-api";

export function siteUrl(path: string) {
  const site=new URL(process.env.SITE_URL??"http://localhost:3000");
  if (!["http:","https:"].includes(site.protocol) || site.username || site.password || site.pathname!=="/" || site.search || site.hash) throw Error("Invalid SITE_URL");
  return site.origin+path;
}
export function meta(path:string,title:string,description:string,noindex=false,article=false):Metadata {
  const canonical=siteUrl(path);
  return {title,description,alternates:{canonical},robots:noindex?{index:false,follow:false}:undefined,
    openGraph:{title,description,url:canonical,siteName:"The Press Release",locale:"en_NZ",type:article?"article":"website"},
    twitter:{card:"summary",title,description}};
}
export async function discoveryMeta(path:string,title:string,description:string,query:Query={}) {
  const p=parameters(query);
  const {demo}=await api<{demo:boolean}>("edition");
  const selection=["q","topic","tag","industry","region","city","from","to","featured"].filter(k=>p.has(k))
    .map(k=>k==="q" ? "“"+p.get(k)+"”" : k+" "+p.get(k)).join(", ");
  const pageTitle=[title,selection,p.has("page")?"Continued results":""].filter(Boolean).join(" · ");
  return meta(path+(p.size?"?"+p:""),pageTitle,selection?description+" Filters: "+selection+".":description,demo);
}
