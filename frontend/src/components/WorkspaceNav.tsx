"use client";
import {NavigationLink as Link} from './ReleaseNavigation';
import {usePathname} from 'next/navigation';
export default function WorkspaceNav({links,label}:{links:string[][];label:string}){
  const path=usePathname();
  const active=links.filter(([href])=>path===href||path.startsWith(href+'/')).sort(([a],[b])=>b.length-a.length)[0]?.[0];
  return <nav className="workspace-nav" aria-label={label}>{links.map(([href,text])=><Link prefetch={false} href={href} key={href} aria-current={active===href?'page':undefined}>{text}</Link>)}</nav>;
}
