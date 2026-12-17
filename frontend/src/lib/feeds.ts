import {convert,extract,renderRich} from "../../../backend/src/releases/format";
import {renderBody} from "../../../backend/src/releases/format";
import type {Detail} from "./public-api";
import "server-only";
import {api,type Category,type Results,type Room} from "./public-api";
import {identity,siteUrl} from "./seo";

export function xml(value:string) {
  return Array.from(value).filter(ch=>{
    const n=ch.codePointAt(0)!;
    return n===9 || n===10 || n===13 || (n>=32 && n<=0xd7ff) || (n>=0xe000 && n<=0xfffd) || (n>=0x10000 && n<=0x10ffff);
  }).join("").replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;").replaceAll("'","&apos;");
}
function documentResponse(body:string,type:string,demo:boolean) {
  const headers:Record<string,string>={"Content-Type":type+"; charset=utf-8","Cache-Control":"no-store"};
  if(demo) headers["X-Robots-Tag"]="noindex, nofollow";
  return new Response('<?xml version="1.0" encoding="UTF-8"?>\n'+body,{headers});
}
export async function feed(type?:"industries"|"locations"|"categories"|"tags",slug?:string) {
  const site=await identity();
  const query=new URLSearchParams({limit:"50"});
  let label="New Zealand press releases",path="/press-releases";
  if (type) {
    const category=(await api<Category[]>(type)).find(c=>c.slug===slug);
    if(!category) return new Response("Not found",{status:404});
    query.set(category.kind,category.slug); const term=await api<{seoTitle?:string}>('terms/'+type+'/'+slug); label=term.seoTitle||category.name+" releases";path="/"+type+"/"+category.slug;
  }
  const [data,{demo}]=await Promise.all([api<{items:Detail[]}>("feed",query),api<{demo:boolean}>("edition")]);
  const items=data.items.map(r=>{
    const url=xml(siteUrl("/press-releases/"+r.slug));
    const text=r.bodyRich?r.body??"":extract(convert(r.body??"",true));
    const html=r.bodyRich?renderRich(r.bodyRich,r.media.images,"story",siteUrl("")):renderBody(r.body??"");
    return `<item><title>${xml(r.seoTitle||r.title)}</title><link>${url}</link><guid>${url}</guid><pubDate>${new Date(r.publishedAt).toUTCString()}</pubDate><description>${xml((r.isDemo?"Demo content. ":"")+(r.seoDescription||r.summary||text.slice(0,300)||r.title))}</description><content:encoded>${xml(html)}</content:encoded></item>`;
  }).join("");
  return documentResponse(`<rss version="2.0" xmlns:content="http://purl.org/rss/1.0/modules/content/"><channel><title>${xml(label)}</title><link>${xml(siteUrl(path))}</link><description>${xml(label)} on ${xml(site.name)}</description>${items}</channel></rss>`,"application/rss+xml",demo||!site.index);
}
export async function sitemap(){
  const site=await identity();
  if(!site.sitemap)return new Response("Not found",{status:404});
  const [categories,tags,industries,locations,rooms,{demo}]=await Promise.all([api<Category[]>("categories"),api<Category[]>("tags"),api<Category[]>("industries"),api<Category[]>("locations"),api<Room[]>("newsrooms"),api<{demo:boolean}>("edition")]);
  const paths=["/","/press-releases","/featured","/industries","/locations","/pricing","/faqs","/how-it-works","/why-us","/contact","/editorial-guidelines","/terms","/privacy",
    ...categories.map(t=>"/categories/"+t.slug),...tags.map(t=>"/tags/"+t.slug),...industries.map(i=>"/industries/"+i.slug),...locations.map(l=>"/locations/"+l.slug),...rooms.map(o=>"/newsroom/"+o.slug)];
  const query=new URLSearchParams({limit:"50"});
  for(;;){
    const page=await api<Results>("releases",query);
    paths.push(...page.items.map(r=>"/press-releases/"+r.slug));
    if(!page.next) break;
    query.set("page",page.next);
  }
  return documentResponse('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+paths.map(path=>"<url><loc>"+xml(siteUrl(path))+"</loc></url>").join("")+"</urlset>","application/xml",demo||!site.index);
}
