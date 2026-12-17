import Link from 'next/link';
import {siteUrl} from '@/lib/seo';

export default function Breadcrumbs({title,path}:{title:string;path:string}){
  const base=path.split('/')[1],parents:Record<string,string>={'press-releases':'Latest releases',industries:'Industries',locations:'Locations'};
  const levels=[['Home','/'],...(parents[base]&&path!=='/'+base?[[parents[base],'/'+base]]:[]),[title,path]];
  return <nav className="public-trail" aria-label="Breadcrumbs">
    <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify({
      '@context':'https://schema.org','@type':'BreadcrumbList',
      itemListElement:levels.map(([name,url],i)=>({'@type':'ListItem',position:i+1,name,item:siteUrl(url)}))
    }).replaceAll('<','\\u003c')}}/>
    {levels.map(([name,url],i)=>i===levels.length-1?<span aria-current="page" key={url}>{name}</span>:<Link key={url} prefetch={false} href={url}>{name}</Link>)}
  </nav>;
}
