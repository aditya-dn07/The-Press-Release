import Link from 'next/link';
import type {ReactNode} from 'react';
import Icon from './Icon';

export default function StaffAccessPage({title,description,children}:{title:string;description:string;children:ReactNode}){
  return <div className="staff-access-page">
    <a className="skip-link" href="#main-content">Skip to content</a>
    <header className="staff-access-header"><Link href="/" className="staff-access-brand"><span className="staff-access-mark">pr.</span><span>The Press Release<small>Publishing workspace</small></span></Link><Link href="/">View website <Icon name="external" size={16}/></Link></header>
    <main id="main-content" tabIndex={-1} className="staff-access-main">
      <aside className="staff-access-intro"><span className="staff-access-badge"><Icon name="shield" size={18}/> Staff access</span><h2>A clear view.<br/>Complete control.</h2><p>Your workspace for editorial review, publication and administration.</p><ul><li><Icon name="file"/>Review and manage submissions</li><li><Icon name="users"/>Manage publishers and your team</li><li><Icon name="shield"/>Protected by multi-factor authentication</li></ul></aside>
      <section className="staff-access-card"><div className="staff-access-card-icon"><Icon name="shield" size={25}/></div><p className="auth-eyebrow">THE PRESS RELEASE</p><h1>{title}</h1><p className="auth-card-intro">{description}</p>{children}</section>
    </main><footer className="staff-access-footer"><span>The Press Release</span><Link href="/login">Looking for your reader account? Sign in here <Icon name="arrow" size={16}/></Link></footer>
  </div>;
}
