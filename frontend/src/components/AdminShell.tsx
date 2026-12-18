"use client";
import Form from 'next/form';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState, type ReactNode, type KeyboardEvent } from 'react';
import { useReader } from './ReaderSession';
import { request } from '@/lib/reader-client';
import AdminIcon from './AdminIcon';
import {NavigationLink as Link} from './ReleaseNavigation';

const pages = [
  ['/admin', 'Overview', 'grid', 'Your publishing workspace, at a glance.'],
  ['/admin/review', 'Review queue', 'file', 'Review submissions and move stories toward publication.'],
  ['/admin/publishers', 'Publishers', 'users', 'Find publisher accounts, view their teams and open their articles.'],
  ['/admin/articles', 'Articles', 'archive', 'Read drafts, review submissions and publish approved articles.'],
  ['/admin/organisations', 'Organisations', 'building', 'Verify publishers and manage their public newsrooms.'],
  ['/admin/taxonomy', 'Taxonomy', 'layers', 'Keep industries, locations and categories organised.'],
  ['/admin/curation', 'Homepage', 'grid', 'Order featured stories and choose the sections readers see.'],
  ['/admin/media','Media library','image','Upload and manage images for public pages and FAQs.'],
  ['/admin/pages','Pages','book','Prepare, preview and publish public copy.'],
  ['/admin/settings','Settings','grid','Manage site identity, navigation and discoverability.'],
  ['/admin/packages','Packages','layers','Set pricing and operating limits for publishers.'],
  ['/admin/guidelines', 'Guidelines', 'book', 'Manage the editorial standards your publishers see.'],
  ['/admin/readers', 'Readers', 'users', 'Manage account access with privacy and accountability.'],
  ['/admin/staff', 'Staff', 'shield', 'Manage named team members, roles and secure access.'],
  ['/admin/reports','Reports','grid','Publication trends and editorial turnaround.'],
  ['/admin/subscribers','Subscribers','users','Newsletter consent and unsubscribe requests.'],
  ['/admin/inbox','Inbox','file','Manage local contact messages.'],
  ['/admin/audit', 'Audit log', 'history', 'A record of changes and operational actions.'],
] as const;

const groups = [
  ['Publishing', ['Overview','Review queue','Articles']],
  ['Content', ['Homepage','Taxonomy','Pages','Media library','Guidelines']],
  ['People', ['Publishers','Organisations','Readers','Staff']],
  ['Operations', ['Reports','Subscribers','Inbox','Packages','Settings','Audit log']],
] as const;
const actions:Record<string,[string,string]>={
  Reports:['#reports','Filter report'],Subscribers:['#access','View subscribers'],Inbox:['#access','Open inbox'],
  'Media library':['/admin/pages','Edit pages'],
  Pages:['#content-editor','Edit page'],Settings:['#content-editor','Site identity'],Packages:['#create-plan','Add package'],
  Homepage:['/','View homepage'], Overview:['/admin/review','Open queue'], 'Review queue':['#review-queue','Find submission'],
  Publishers:['#new-publisher','Add publisher'], Articles:['/admin/review','Review queue'],
  Organisations:['/admin/publishers','Find publisher'], Taxonomy:['#panel-form','Add a term'],
  Readers:['#panel-form','Find account'], Staff:['#panel-form','Invite member'],
  Guidelines:['/editorial-guidelines','View live page'], 'Release review':['/admin/review','Open queue'],
};
export default function AdminShell({ inbox, administrator, passwordOnlyAdmin=false, children }: { inbox:boolean;administrator: boolean; passwordOnlyAdmin?: boolean; children: ReactNode }) {
  const path = usePathname(), { me, ready } = useReader();
  const [open, setOpen] = useState(false), [collapsed, setCollapsed] = useState(false), [leaving, setLeaving] = useState(false), [error, setError] = useState('');
  const account=useRef<HTMLDetailsElement>(null);
  useEffect(()=>{
    function outside(e:Event){if(account.current&&!account.current.contains(e.target as Node))account.current.open=false;}
    document.addEventListener('pointerdown',outside);
    document.addEventListener('focusin',outside);
    return ()=>{document.removeEventListener('pointerdown',outside);document.removeEventListener('focusin',outside);};
  },[]);
  const toggle = useRef<HTMLButtonElement>(null);
  const sidebar = useRef<HTMLElement>(null);
  useEffect(() => { if (open) sidebar.current?.querySelector<HTMLButtonElement>('.admin-mobile-close')?.focus(); }, [open]);
  useEffect(() => {
    const desktop = window.matchMedia('(min-width: 961px)');
    const leaveMobileMenu = () => { if (desktop.matches) setOpen(false); };
    desktop.addEventListener('change', leaveMobileMenu);
    return () => desktop.removeEventListener('change', leaveMobileMenu);
  }, []);
  const current = pages.find(([href]) => path === href || (['/admin/articles','/admin/organisations'].includes(href) && path.startsWith(href+'/'))) ?? (path === '/admin/security' ? ['/admin/security', 'Security', 'shield', 'Keep your staff account and authentication secure.'] : ['/admin', 'Release review', 'file', 'Review the submitted version and manage its publication.']);
  const name = me?.name ?? 'Staff account', initials = name.split(/\s+/).filter(Boolean).slice(0, 2).map(word => word[0]).join('').toUpperCase();
  const action=actions[current[1]];
  const links = administrator ? pages.filter(([path])=>inbox||path!=="/admin/inbox") : pages.slice(0, 2);
  function close() { setOpen(false); requestAnimationFrame(() => toggle.current?.focus()); }
  function keepMenuFocus(event: KeyboardEvent<HTMLElement>) {
    if (!open || event.key !== 'Tab') return;
    const controls = Array.from(event.currentTarget.querySelectorAll<HTMLElement>('a[href],button:not([disabled])')).filter(element => element.getClientRects().length > 0);
    const first = controls[0], last = controls[controls.length - 1];
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
  }
  async function logout() {
    if (!ready || leaving) return;
    setLeaving(true); setError('');
    try { await request('auth/logout', 'POST', {}); window.location.assign('/admin/login'); }
    catch { setError('Unable to sign out. Please retry.'); setLeaving(false); }
  }
  return <div className="admin-shell" data-collapsed={collapsed} data-menu-open={open} onKeyDown={event => { if (event.key === 'Escape' && open) close(); }}>
    <a className="skip-link" href="#main-content">Skip to content</a>
    {open && <button className="admin-scrim" aria-label="Close navigation" onClick={close}/>}
    <aside className="admin-sidebar" id="admin-sidebar" aria-label="Workspace sidebar" ref={sidebar} onKeyDown={keepMenuFocus}>
      <button className="admin-mobile-close admin-icon-button" aria-label="Close sidebar" onClick={close}><AdminIcon name="close"/></button>
      <Link href="/admin" className="admin-brand" prefetch={false} onClick={() => setOpen(false)} title="Administration home" aria-label={collapsed ? 'pr. The Press Release publishing workspace' : undefined}><span className="admin-brand-mark">pr<span>.</span></span><span className="admin-brand-copy">The Press Release<small>Publishing workspace</small></span></Link>
      <nav aria-label="Staff navigation" className="admin-side-nav">
        {groups.map(([group,names])=>{
          const items=links.filter(([,label])=>(names as readonly string[]).includes(label));
          return items.length?<div className="desk-group" key={group}><div className="admin-space-label">{group}</div>
          {items.map(([href, label, icon]) => <Link key={href} href={href} prefetch={false} title={label} aria-current={path === href || (['/admin/articles','/admin/organisations'].includes(href) && path.startsWith(href+'/')) || (href === '/admin/review' && path.startsWith('/admin/releases/')) ? 'page' : undefined} onClick={() => setOpen(false)}><AdminIcon name={icon}/><span>{label}</span>{label === 'Overview' && <span className="admin-nav-dot"/>}</Link>)}</div>:null;
        })}
      </nav>
      <div className="admin-sidebar-bottom"><div className="admin-space-label">ACCOUNT</div>{!passwordOnlyAdmin&&<Link href="/admin/security" prefetch={false} title="Security" aria-current={path === '/admin/security' ? 'page' : undefined} onClick={() => setOpen(false)}><AdminIcon name="shield"/><span>Security</span></Link>}<Link href="/" prefetch={false} title="View website"><AdminIcon name="external"/><span>View website</span></Link><div className="admin-side-profile"><span className="admin-avatar">{initials}</span><span><strong>{name}</strong><small>{administrator ? 'Administrator' : 'Editor'}</small></span><span className="admin-presence" title="Signed in"/></div></div>
    </aside>
    <div className="admin-workspace" inert={open}>
      <header className="admin-topbar">
        <div className="admin-topbar-left"><button className="admin-mobile-toggle admin-icon-button" ref={toggle} aria-label={open ? 'Close menu' : 'Open menu'} aria-expanded={open} aria-controls="admin-sidebar" onClick={() => setOpen(!open)}><AdminIcon name={open ? 'close' : 'menu'}/></button><button className="admin-desktop-toggle admin-icon-button" aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} aria-expanded={!collapsed} aria-controls="admin-sidebar" onClick={() => setCollapsed(!collapsed)}><AdminIcon name="menu"/></button><nav aria-label="Breadcrumb" className="admin-breadcrumb"><span><Link href="/admin">Workspace</Link></span><AdminIcon name="chevron" size={13}/><strong aria-current="page">{current[1]}</strong></nav></div>
        <Form className="admin-topbar-search" action="/admin/review" prefetch={false} role="search"><label className="sr-only" htmlFor="admin-search">Search workspace</label><AdminIcon name="search" size={16}/><input id="admin-search" name="q" type="search" maxLength={160} placeholder="Search submissions…"/><button type="submit" aria-label="Search workspace"><AdminIcon name="arrow" size={15}/></button></Form>
        <div className="admin-topbar-right"><span className="admin-secure"><AdminIcon name="shield" size={15}/> {passwordOnlyAdmin?'Password protected':'MFA protected'}</span><Link href="/" prefetch={false} className="admin-website-link">View website <AdminIcon name="external" size={15}/></Link><span className="admin-topbar-divider"/><details className="desk-account" ref={account} onKeyDown={event=>{
          if(event.key==='Escape'){event.currentTarget.open=false;event.currentTarget.querySelector('summary')?.focus();}
        }}>
          <summary><span className="sr-only">Account menu for </span><span className="admin-avatar">{initials}</span><span className="desk-role">{administrator?'Administrator':'Editor'}</span></summary>
          <div><strong>{name}</strong><small>{administrator?'Administrator':'Editor'}</small>
            {!passwordOnlyAdmin&&<Link href="/admin/security" onClick={()=>{account.current!.open=false;}}>Account security</Link>}
            <Link href="/" prefetch={false}>Open public site</Link>
            <button type="button" onClick={()=>void logout()} disabled={!ready || leaving}>Sign out</button>
          </div>
        </details><button className="admin-icon-button" onClick={() => void logout()} disabled={!ready || leaving} aria-label="Log out" title="Log out"><AdminIcon name="logout" size={19}/></button></div>
      </header>
      <main id="main-content" tabIndex={-1} className="admin-main press-main">
        <div className="admin-page-heading"><div><div className="admin-eyebrow">{administrator ? 'ADMINISTRATION' : 'EDITORIAL WORKSPACE'}</div><h1>{current[1] === 'Overview' ? 'Dashboard' : current[1]}</h1><p>{current[3]}</p></div><div className="desk-actions">{action&&<Link className="desk-primary" href={action[0]} prefetch={false}>{action[1]}</Link>}<button className="admin-refresh" onClick={() => window.location.reload()}><AdminIcon name="refresh" size={16}/> Refresh</button></div></div>
        {error && <p role="alert" className="admin-error">{error}</p>}
        <div className="admin-content">{children}</div>
        <footer className="admin-workspace-footer"><span>© The Press Release</span><span>Editorial control. Clear accountability.</span></footer>
      </main>
    </div>
  </div>;
}
