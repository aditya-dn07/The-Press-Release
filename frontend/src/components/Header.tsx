"use client";
import Image from "next/image";
import Link from "next/link";
import {usePathname} from "next/navigation";
import {useRef,useState} from "react";
import {AccountMenu} from "./ReaderSession";

const links = [["/press-releases","Latest"],["/featured","Featured"],["/industries","Industry"],["/locations","Location"]] as const;
export default function Header() {
  const [open,setOpen]=useState(false);
  const menu=useRef<HTMLButtonElement>(null);
  const pathname=usePathname();
  return <><a className="skip-link" href="#main-content">Skip to content</a>
    <div className="mast-utility"><div className="press-width"><span><span className="edition-dot" aria-hidden="true"/> Aotearoa New Zealand</span>
      <div><Link prefetch={false} href="/how-it-works">How it works</Link><Link prefetch={false} href="/contact">Contact</Link></div></div></div>
    <header className="mast" onKeyDown={e=>{if(e.key==='Escape'){setOpen(false);menu.current?.focus();}}}><div className="mast-inner">
      <Link className="mast-brand" prefetch={false} href="/" aria-label="The Press Release home"><Image src="/assets/logo-tpr.png" width={180} height={60} alt="The Press Release" priority /></Link>
      <div className="mast-navigation" id="mast-navigation" data-open={open}>
        <nav aria-label="Main navigation">{links.map(([href,label])=><Link key={href} prefetch={false} href={href} onClick={()=>setOpen(false)}
          aria-current={pathname===href||pathname.startsWith(href+'/')?'page':undefined}>{label}</Link>)}</nav>
        <form action="/press-releases" role="search"><label className="sr-only" htmlFor="header-search">Search releases</label>
          <input id="header-search" type="search" name="q" maxLength={160} placeholder="Search the newsroom" />
          <button aria-label="Search"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4 4"/></svg></button></form>
        <AccountMenu/>
      </div>
      <Link prefetch={false} className="submit-link" href="/client/start">Submit Release <span aria-hidden="true">↗</span></Link>
      <button ref={menu} type="button" className="mast-menu" aria-expanded={open} aria-controls="mast-navigation" aria-label={open?'Close menu':'Open menu'} onClick={()=>setOpen(!open)}>
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">{open?<path d="m6 6 12 12M6 18 18 6"/>:<path d="M4 6h16M4 12h16M4 18h16"/>}</svg>
      </button>
    </div></header></>;
}
