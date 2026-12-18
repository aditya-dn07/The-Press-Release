"use client";
import {useIdentity} from "./SiteIdentity";
import Image from "next/image";
import Form from "next/form";
import {usePathname} from "next/navigation";
import {useRef,useState} from "react";
import {AccountMenu} from "./ReaderSession";
import Icon from "./Icon";
import { NavigationLink as Link } from "./ReleaseNavigation";

const links = [["/press-releases","Latest"],["/featured","Featured"],["/industries","Industry"],["/locations","Location"]] as const;
export default function Header() {
  const site=useIdentity();
  const [open,setOpen]=useState(false);
  const menu=useRef<HTMLButtonElement>(null);
  const pathname=usePathname();
  return <><a className="skip-link" href="#main-content">Skip to content</a>
    {site.banner&&<div className="site-notice">{site.banner}</div>}
    <div className="mast-utility"><div className="press-width"><span><span className="edition-dot" aria-hidden="true"/> Aotearoa New Zealand</span>
      <div><Link prefetch={false} href="/how-it-works">How it works</Link><Link prefetch={false} href="/contact">Contact</Link></div></div></div>
    <header className="mast" onKeyDown={e=>{if(e.key==='Escape'&&open){setOpen(false);menu.current?.focus();}}}><div className="mast-inner">
      <Link className="mast-brand" prefetch={false} href="/" aria-label={site.name+" home"}><Image src={site.logo} width={180} height={60} alt={site.name} priority /></Link>
      <button ref={menu} type="button" className="mast-menu" aria-expanded={open} aria-controls="mast-navigation" aria-label={open?'Close menu':'Open menu'} onClick={()=>setOpen(!open)}>
        <Icon name={open?"close":"menu"} size={22}/>
      </button>
      <div className="mast-navigation" id="mast-navigation" data-open={open}>
        <nav aria-label="Main navigation">{links.map(([href,label])=><Link key={href} prefetch={false} href={href} onClick={()=>setOpen(false)}
          aria-current={pathname===href||pathname.startsWith(href+'/')?'page':undefined}>{label}</Link>)}</nav>
        <Form action="/press-releases" prefetch={false} role="search" onSubmit={()=>setOpen(false)}><label className="sr-only" htmlFor="header-search">Search releases</label>
          <input id="header-search" type="search" name="q" maxLength={160} placeholder="Search" />
          <button aria-label="Search"><Icon name="search" size={18}/></button></Form>
      </div>
      <AccountMenu/>
    </div></header></>;
}
