"use client";
import Link from 'next/link';
import {useCms} from "@/lib/cms-media";
import {useCallback,useEffect,useState} from 'react';
import {request,ApiError} from '@/lib/reader-client';
import RichTextEditor,{formRich} from "./RichTextEditor";
import RichCopy from "./RichCopy";
import type {Rich} from "../../../backend/src/releases/format";
import Taxonomy, { type Terms } from './Taxonomy';
import { ConfirmDialog, Skeleton, Toast } from "./AdminUI";
import {STAFF_PERMISSIONS} from "../../../backend/src/permissions/catalogue";
import {useAssurance} from "./Assurance";
import {Assignment} from './Packages';
import AdminIcon from './AdminIcon';
import FieldLabel from "@/components/FieldLabel";

type Row={entitlementRows?:{package:{code:string};overrides:Record<string,number>|null}[];memberships?:{role:string;user:{name:string;status:string}}[];releaseRows?:{title:string;status:string;slug:string}[];id:string;name?:string;email?:string;status?:string;passwordOnlyAdmin?:boolean;slug?:string;website?:string;description?:string;verificationStatus?:string;newsroomActive?:boolean;newsroomSuspended?:boolean;createdAt?:string;action?:string;actor?:string;object?:string;oldValues?:unknown;newValues?:unknown;staffAssignments?:{role:string}[];verificationDecisions?:{status:string;evidenceNote:string;rejectionReason:string|null;decidedAt:string}[]};
export type PanelData=Data;
type Data={rich?:Rich;invitations?:{id:string;email:string;role:string;status:string;createdAt:string}[];history?:{images?:import("@/lib/content").Copy["images"];rich?:Rich;revision:number;body:string;updatedAt:string}[];items?:Row[];pages?:number;body?:string;revision?:number;industry?:Row[];region?:Row[];city?:Row[];topic?:Row[];tag?:Row[];total?:number;verified?:number;suspended?:number;saves?:number;follows?:number;newsletter?:number};
type Reader={id:string;name:string;email:string;status:string;emailVerifiedAt:string|null;createdAt:string;staffAssignments:{role:string}[];sessions:{createdAt:string;expiresAt:string}[];memberships:{role:string;organisation:{name:string}}[]};
const titles:Record<string,string>={organisations:'Organisation verification and newsrooms',taxonomy:'Taxonomy',guidelines:'Editorial guidelines',readers:'Reader management',staff:'Staff accounts',audit:'Audit log'};
const descriptions:Record<string,string>={organisations:'Publisher verification, evidence and newsroom visibility.',taxonomy:'Manage the categories that help readers discover stories.',guidelines:'Publish clear standards and keep a record of every revision.',readers:'Account health and audited operational support.',staff:'Invite your team and manage each account’s access.',audit:'Review recorded actions and the safe values that changed.'};
const icons:Record<string,string>={organisations:'building',taxonomy:'layers',guidelines:'book',readers:'users',staff:'shield',audit:'history'};
const roles=['administrator','editor','finance','support'];
const kinds=['industry','region','city','topic','tag'] as const;
function sectionCount(section:string,data:Data){
  const count=data.items?.length??0;
  switch(section){
    case 'taxonomy': {
      const total=kinds.reduce((sum,k)=>sum+(data[k]?.length??0),0);
      return total+(total===1?' category':' categories');
    }
    case 'guidelines': return 'Revision '+(data.revision??0);
    case 'readers': return (data.total??0)+(data.total===1?' account':' accounts');
    case 'audit': return count+(count===1?' event':' events')+' on this page';
    case 'staff': return count+(count===1?' team member':' team members');
    default: return count+' on this page';
  }
}
const stamp=(v:string)=>new Intl.DateTimeFormat('en-NZ',{timeZone:'Pacific/Auckland',dateStyle:'medium',timeStyle:'short'}).format(new Date(v));
const initials=(name:string)=>name.split(/\s+/).filter(Boolean).slice(0,2).map(word=>word[0]).join('').toUpperCase();
function download(value:unknown,name:string){const url=URL.createObjectURL(new Blob([JSON.stringify(value,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
function Empty({icon,title,copy}:{icon:string;title:string;copy:string}){return <div className="admin-section-empty"><span className="admin-section-icon"><AdminIcon name={icon}/></span><h3>{title}</h3><p>{copy}</p></div>;}
function FormHeading({step,title,copy}:{step?:string;title:string;copy:string}){return <div className="admin-form-heading">{step&&<span className="admin-step">{step}</span>}<div><h3>{title}</h3><p>{copy}</p></div></div>;}

export default function AdminPanel({section,currentUserId,initialQuery='',directory=false,initial}:{initial?:Data;section:string;currentUserId:string;initialQuery?:string;directory?:boolean}){
  const library=useCms();
  const [confirm,setConfirm]=useState<{phrase:string;title:string;run:()=>void}|null>(null);
  const {assured,modal}=useAssurance(), send=section==='taxonomy'?request:assured;
  const query=new URLSearchParams(initialQuery);
  const [results,setResults]=useState<{items:{name:string;hint:string;status:string;verified:boolean}[];page:number;pages:number}|null>(null);
  const [data,setData]=useState<Data|null>(initial??null),[message,setMessage]=useState(''),[error,setError]=useState(''),[needsMfa,setNeedsMfa]=useState(false),[busy,setBusy]=useState(false),[page,setPage]=useState(1),[paged,setPaged]=useState(false),[reader,setReader]=useState<Reader|null>(null);
  const reportError=useCallback((e:unknown)=>{setError((e as Error).message);setNeedsMfa(e instanceof ApiError&&e.code==='step_up_required');},[]);
  const load=useCallback(async()=>{try{setData(await send<Data>('admin/'+section+(['audit','organisations'].includes(section)?'?page='+page+(initialQuery?'&'+initialQuery:''):''))??{});setError('');setNeedsMfa(false);}catch(e){reportError(e);}},[section,page,reportError,send,initialQuery]);
  useEffect(()=>{if(!initial||paged)void Promise.resolve().then(load);},[initial,paged,load]);
  async function act(path:string,method:string,body:unknown,success='Saved. The server confirmed this change.'){
    setBusy(true);setMessage('');setError('');try{const r=await send(path,method,body);setMessage(success);await load();return r;}catch(e){reportError(e);}finally{setBusy(false);}
  }
  const fields=(form:HTMLFormElement)=>new FormData(form);
  return <section id="panel-form" className="admin-panel admin-section-panel" data-section={section}>
    <header className="admin-section-heading"><span className="admin-section-icon"><AdminIcon name={icons[section]}/></span><div><h2>{titles[section]}</h2><p>{descriptions[section]}</p></div>{data&&<span className="admin-count">{sectionCount(section,data)}</span>}</header>
    {confirm&&<ConfirmDialog title={confirm.title} phrase={confirm.phrase} onClose={()=>setConfirm(null)} onConfirm={confirm.run}><p>Existing sessions will end. Check the account address before continuing.</p></ConfirmDialog>}
    {modal}<Toast>{busy?'Saving…':message}</Toast>
    {error&&<div role="alert" className="admin-panel-error"><div><strong>{needsMfa?'Verification required':'Unable to complete this action'}</strong><p>{error}</p></div>{needsMfa?<Link className="submit-link" href={'/admin/security?returnTo='+encodeURIComponent('/admin/'+section)}>Verify MFA again</Link>:<button type="button" disabled={busy} onClick={()=>void load()}>Reload panel</button>}</div>}
    {!data&&!error&&<Skeleton label="Loading panel…"/>}
    {data&&<>
      {section==='readers'&&<>
        <div className="metrics-grid admin-reader-metrics">{[['Accounts',data.total],['Verified accounts',data.verified],['Suspended accounts',data.suspended],['Saved articles, total',data.saves],['Follows, total',data.follows],['Newsletter opt-ins',data.newsletter]].map(([label,value])=><div className="metric" key={label}><span>{label}</span><strong>{value??0}</strong></div>)}</div>
        <div className="admin-section-split"><div className="admin-form-card"><FormHeading title="Find an account" copy="Enter the exact email and explain why access is needed."/>
          <form className="contact-fields" onSubmit={async e=>{e.preventDefault();const f=fields(e.currentTarget);setBusy(true);setMessage('');setError('');setReader(null);try{const r=await request<{user:Reader|null}>('admin/readers/lookup','POST',{email:f.get('email'),reason:f.get('reason')});setReader(r.user);setMessage(r.user?'Account found.':'No matching account.');setNeedsMfa(false);}catch(e){reportError(e);}finally{setBusy(false);}}}>
            <label><FieldLabel>Exact account email</FieldLabel><input name="email" type="email" required maxLength={254} autoComplete="off" placeholder="reader@example.com"/></label><label><FieldLabel>Operational reason</FieldLabel><textarea name="reason" required minLength={10} maxLength={2000} placeholder="Describe the account support request…"/></label><div className="admin-form-footer"><button disabled={busy}>Look up account</button><span>Lookup is recorded in the audit log.</span></div>
          </form>
        </div><aside className="admin-help-card"><AdminIcon name="shield" size={24}/><h3>Privacy comes first</h3><p>Individual reading choices are private. Account lookup requires an operational reason and is audited.</p><ul><li>Use an exact account email.</li><li>Record a clear reason for each action.</li><li>Staff accounts are managed in Staff.</li></ul></aside></div>
        {directory&&<details className="admin-disclosure"><summary>Account directory</summary>
          <form className="contact-fields" onSubmit={async e=>{e.preventDefault();const f=fields(e.currentTarget);
            setResults(await act("admin/readers/directory","POST",{role:f.get("role"),page:Number(f.get("page")),q:f.get("q"),reason:f.get("reason")},"Directory access recorded.") as typeof results??null);
          }}>
          <label>Account type<select name="role"><option value="reader">Readers</option><option value="publisher">Publishers</option></select></label>
          <label>Search by name<input name="q" maxLength={120}/></label><label><FieldLabel>Page</FieldLabel><input type="number" defaultValue={1} min={1} max={10000} required name="page"/></label>
          <label><FieldLabel>Access reason</FieldLabel><textarea minLength={10} name="reason" required maxLength={2000}/></label><button disabled={busy}>Search accounts</button></form>
          {results&&<><p>{results.items.length?'Page '+results.page+' of '+results.pages:'No accounts found.'}</p>{results.items.map((r,i)=><p key={i}>{r.name} · {r.hint} · {r.status} · {r.verified?'Verified':'Unverified'}</p>)}</>}
        </details>}
        {reader&&<article className="workspace-card admin-record"><header className="admin-record-heading"><span className="admin-avatar">{initials(reader.name)}</span><div><h3>{reader.name}</h3><p>{reader.email}</p></div><span className="status-chip" data-status={reader.status}>{reader.status}</span></header><div className="admin-record-meta"><span>{reader.emailVerifiedAt?'Email verified':'Email not verified'}</span><span>Joined {stamp(reader.createdAt)}</span><span>{reader.memberships.length} active organisation memberships</span></div>
          <details className="admin-disclosure"><summary>Roles and sessions</summary>
            {reader.memberships.map((m,i)=><p key={i}>{m.organisation.name} · {m.role.replaceAll('_',' ')}</p>)}
            {reader.staffAssignments.map(a=><p key={a.role}>Staff · {a.role}</p>)}
            <h4>Active sessions</h4>{reader.sessions.length?reader.sessions.map((s,i)=><p key={i}>{stamp(s.createdAt)} – {stamp(s.expiresAt)} NZ</p>):<p>No active sessions.</p>}
          </details>
          <form className="contact-fields" onSubmit={e=>{e.preventDefault();const f=fields(e.currentTarget);void act('admin/readers/'+reader.id+'/status','PATCH',{status:reader.status==='active'?'suspended':'active',reason:f.get('reason')}).then(r=>{if(r)setReader({...reader,sessions:[],status:reader.status==='active'?'suspended':'active'});});}}><label><FieldLabel>Account action reason</FieldLabel><textarea name="reason" required minLength={10} maxLength={2000}/></label><div className="admin-form-footer"><button className={reader.status==='active'?'admin-danger':''} disabled={busy||reader.staffAssignments.length>0}>{reader.status==='active'?'Suspend account':'Restore account'}</button><button type="button" disabled={busy} onClick={async e=>{const form=e.currentTarget.form!;if(!form.reportValidity())return;const r=await act('admin/readers/export','POST',{email:reader.email,reason:fields(form).get('reason')},'Operational account export recorded.');if(r)download(r,'operational-account.json');}}>Export account details</button>{!reader.emailVerifiedAt&&reader.status==='active'&&!reader.staffAssignments.length&&<button type="button" disabled={busy} onClick={e=>{const form=e.currentTarget.form!;if(form.reportValidity())void act('admin/readers/'+reader.id+'/resend','POST',{reason:fields(form).get('reason')},'Verification email requested.');}}>Resend verification</button>}</div></form>
        </article>}
      </>}
      {section==='guidelines'&&<>
        <div className="admin-section-split"><div className="admin-form-card"><FormHeading title="Public guidance" copy="The current wording is shown on your editorial guidelines page."/>
          <form className="contact-fields" key={data.revision??0} onSubmit={e=>{e.preventDefault();void act('admin/guidelines','PATCH',{imageRevisions:library?.revisions,revision:data.revision??0,body:fields(e.currentTarget).get('body'),rich:formRich(fields(e.currentTarget),'body')});}}><RichTextEditor label="Public editorial guidance" profile="page" limit={20000} text={data.body??''} value={data.rich} name="body"/><div className="admin-form-footer"><button disabled={busy}>Save guidelines</button><span>Revision {data.revision??0} · Rich text</span></div></form>
        </div><aside className="admin-help-card"><AdminIcon name="book" size={24}/><h3>Before publishing</h3><p>Review facts, attribution, rights and the standards you ask publishers to meet.</p><p>Saving publishes the wording immediately. Previous revisions stay available below.</p><Link href="/editorial-guidelines" target="_blank" rel="noopener noreferrer">View public guidelines <AdminIcon name="external" size={14}/></Link></aside></div>
        {!!data.history?.length&&<details className="admin-disclosure admin-guideline-history"><summary>Previous guideline revisions <span className="admin-count">{data.history.length}</span></summary>{data.history.map(h=><article className="admin-revision" key={h.revision}><h3>Revision {h.revision}</h3><p className="admin-muted">{stamp(h.updatedAt)} Pacific/Auckland</p><RichCopy images={h.images} text={h.body} rich={h.rich}/></article>)}</details>}
      </>}
      {section==='organisations'&&<div className="admin-record-list">
        {query.has('id')?<Link href="/admin/organisations">All organisations</Link>:<form action="/admin/organisations" className="contact-fields admin-form-card">
          <label>Organisation name<input name="q" defaultValue={query.get('q')??''} maxLength={160}/></label>
          <label>Verification status<select name="status" defaultValue={query.get('status')??''}><option value="">All statuses</option>
          {['pending_verification','verified','unverified','denied','suspended'].map(v=><option key={v} value={v}>{v.replaceAll('_',' ')}</option>)}</select></label>
          <div className="reader-row"><button>Find organisations</button><Link href="/admin/organisations?status=pending_verification">Pending verification</Link></div>
        </form>}{!data.items?.length&&<Empty icon="building" title="No organisations yet." copy="Publisher verification requests will appear here."/>}{data.items?.map(o=><article className="workspace-card admin-record" key={o.id}>
        <header className="admin-record-heading"><span className="admin-section-icon"><AdminIcon name="building"/></span><div><h3>{o.name}</h3><p>{o.website||'No website supplied'}</p></div><span className="status-chip" data-status={o.verificationStatus}>{o.verificationStatus?.replaceAll('_',' ')}</span></header>
        {query.has('id')?<><Assignment org={{id:o.id,name:o.name!,entitlementRows:o.entitlementRows??[]}}/><h4>Members</h4>{o.memberships?.length?o.memberships.map((m,i)=><p key={i}>{m.user.name} · {m.role.replaceAll('_',' ')} · {m.user.status}</p>):<p>No active members.</p>}
        <h4>Recently updated releases</h4>{o.releaseRows?.length?o.releaseRows.map((r,i)=><p key={i}>{r.title||'Untitled'} · {r.status}</p>):<p>No releases yet.</p>}
        <Link href={'/admin/articles?publisher='+o.id}>View all articles</Link></>:<Link href={'/admin/organisations/'+o.id}>Members and releases</Link>}
        <details className="admin-disclosure"><summary>Verification evidence history <span className="admin-count">{o.verificationDecisions?.length??0}</span></summary>{o.verificationDecisions?.length?o.verificationDecisions.map((d,i)=><p key={i}>{stamp(d.decidedAt)} · {d.status} · {d.evidenceNote} {d.rejectionReason}</p>):<p>No verification decisions.</p>}</details>
        <details className="admin-disclosure admin-org-management"><summary>Manage verification and newsroom</summary><div className="admin-record-forms"><div><FormHeading step="01" title="Publisher verification" copy="Record the evidence behind your decision."/>
          <form className="contact-fields" onSubmit={e=>{e.preventDefault();const f=fields(e.currentTarget);void act('admin/organisations/'+o.id+'/verification','PATCH',{status:f.get('status'),note:f.get('note'),...(f.get('status')==='Rejected'?{reason:f.get('note')}: {})});}}><label>Verification decision<select name="status"><option>Verified</option><option>Rejected</option><option>Suspended</option><option>Pending</option></select></label><label><FieldLabel>Evidence and decision reason</FieldLabel><textarea name="note" required minLength={10} maxLength={2000}/></label><div className="admin-form-footer"><button disabled={busy}>Record verification decision</button></div></form>
        </div><div><FormHeading step="02" title="Public newsroom" copy="Manage the publisher’s public presence."/>
          <form className="contact-fields" onSubmit={e=>{e.preventDefault();void act('admin/organisations/'+o.id+'/newsroom','PATCH',{suspended:fields(e.currentTarget).get('suspended')==='on',reason:fields(e.currentTarget).get('reason'),description:fields(e.currentTarget).get('description')});}}><p className="admin-inline-note">Newsroom: {o.newsroomSuspended?'Suspended by staff':o.newsroomActive?'Active':'Inactive'}</p><label className="check-field"><input name="suspended" type="checkbox" defaultChecked={o.newsroomSuspended}/>Hide public newsroom</label><label>Public newsroom description<textarea name="description" maxLength={1000} defaultValue={o.description}/></label><label><FieldLabel>Newsroom moderation reason</FieldLabel><textarea name="reason" required minLength={10} maxLength={2000}/></label><div className="admin-form-footer"><button disabled={busy}>Save newsroom moderation</button></div></form>
        </div></div></details>
      </article>)}</div>}
      {section==='taxonomy'&&<Taxonomy data={data as Terms} busy={busy} act={act} error={error}/>}
      {section==='staff'&&<>
      <details className="admin-disclosure"><summary>Role permissions</summary>{Object.entries(STAFF_PERMISSIONS).map(([role,grants])=><div key={role}><h3>{role}</h3><p>{grants.join(' · ')||'No workspace permissions'}</p></div>)}</details>
      <details className="admin-disclosure"><summary>Recent invitations ({data.invitations?.length??0})</summary>{data.invitations?.length?data.invitations.map(i=><p key={i.id}>{i.email} · {i.role} · {i.status} · {stamp(i.createdAt)}</p>):<p>No invitations yet.</p>}</details>
      <div className="admin-section-split admin-staff-layout"><div className="admin-form-card"><FormHeading title="Invite a named staff member" copy="Send a secure invitation with the right level of access."/>
        <form className="contact-fields" onSubmit={e=>{e.preventDefault();const f=fields(e.currentTarget);void act('staff/invitations','POST',{email:f.get('email'),role:f.get('role')},'Invitation recorded. Ask your colleague to check their inbox and spam folder.');}}><label><FieldLabel>Staff email</FieldLabel><input name="email" type="email" required maxLength={254} autoComplete="off" placeholder="colleague@example.com"/></label><label>Staff role<select name="role" defaultValue="editor">{roles.map(r=><option key={r}>{r}</option>)}</select></label><div className="admin-form-footer"><button disabled={busy}>Invite staff</button></div></form><div className="admin-access-note"><AdminIcon name="shield" size={17}/><p>Named accounts keep actions accountable. Invited staff verify MFA before using the workspace.</p></div>
      </div><div className="admin-record-list"><div className="admin-list-heading"><h3>Your team</h3><p>Role changes and recovery actions are recorded.</p></div>{!data.items?.length&&<Empty icon="users" title="No staff accounts" copy="Accepted invitations will appear here."/>}{data.items?.map(r=><article className="workspace-card admin-record" key={r.id}>
        <header className="admin-record-heading"><span className="admin-avatar">{initials(r.name??'Staff')}</span><div><h3>{r.name}</h3><p>{r.email}</p></div><span className="status-chip" data-status={r.status}>{r.status}</span></header><div className="admin-record-meta"><span className="admin-role-badge">{r.staffAssignments?.map(a=>a.role).join(', ')}</span><span>{r.passwordOnlyAdmin?'ID/password sign-in':'MFA required'}</span></div>
        {r.id===currentUserId&&<p className="admin-inline-note" id={'staff-self-'+r.id}>You are signed in to this account. Another administrator must manage its role, access and recovery.</p>}
        <fieldset className="admin-staff-controls" disabled={r.id===currentUserId} aria-describedby={r.id===currentUserId?'staff-self-'+r.id:undefined}><legend className="sr-only">Access and recovery for {r.name}</legend>
        <form className="contact-fields admin-role-form" onSubmit={e=>{e.preventDefault();const role=fields(e.currentTarget).get('role');const run=()=>void act('staff/'+r.id+'/role','PATCH',{role:role||null});if(!role)setConfirm({title:'Revoke staff access',phrase:r.email!,run});else if(window.confirm('Change this named staff account’s role?'))run();}}><label>New role<select name="role" defaultValue={r.staffAssignments?.[0]?.role}>{roles.map(r=><option key={r}>{r}</option>)}<option value="">Revoke staff access</option></select></label><button disabled={busy}>Update staff role</button></form>
        <div className="admin-account-actions"><span className="admin-action-label">Account access & recovery</span><div className="reader-row"><button type="button" className={r.status==='active'?'admin-danger':''} disabled={busy} onClick={()=>{if(window.confirm('Change account access and revoke its sessions?'))void act('staff/'+r.id+'/status','PATCH',{status:r.status==='active'?'suspended':'active'});}}>{r.status==='active'?'Suspend staff':'Restore staff'}</button><button type="button" disabled={busy} onClick={()=>{if(window.confirm('Send account recovery and revoke existing sessions?'))void act('staff/'+r.id+'/recovery','POST',{action:'password'});}}>Send password recovery</button><button type="button" disabled={busy} onClick={()=>{setConfirm({title:'Reset MFA and require password recovery',phrase:r.email!,run:()=>void act('staff/'+r.id+'/recovery','POST',{action:'reset_mfa'})});}}>Reset staff MFA</button></div></div>
        </fieldset>
      </article>)}</div></div></>}
      {section==='audit'&&<><form action="/admin/audit" className="admin-form-card contact-fields">
        <div className="desk-grid">{[['actor','Actor ID'],['action','Action'],['object','Entity ID'],['from','From (UTC)'],['to','Through (UTC)']].map(([key,label])=>
          <label key={key}>{label}<input name={key} type={['from','to'].includes(key)?'date':'text'} maxLength={100} defaultValue={query.get(key)??''}/></label>)}</div>
        <div className="reader-row"><button>Filter audit log</button><Link href="/admin/audit">Clear filters</Link></div>
      </form><div className="admin-audit-notice"><AdminIcon name="clock" size={17}/><p>All timestamps use Pacific/Auckland. Sensitive payload fields are excluded.</p></div>{!data.items?.length&&<Empty icon="history" title="No audit events yet" copy="Recorded administration activity will appear here."/>}<div className="admin-audit-list">{data.items?.map(r=><article className="audit-entry" key={r.id}><span className="admin-audit-dot" aria-hidden="true"/><header><div><h3>{r.action?.replaceAll('_',' ')}</h3><p>{r.createdAt&&stamp(r.createdAt)}</p></div><span className="admin-role-badge">Recorded</span></header><dl className="admin-audit-meta"><div><dt>Actor</dt><dd>{r.actor??'System'}</dd></div><div><dt>Object</dt><dd>{r.object??'Not recorded'}</dd></div></dl>{r.oldValues!=null&&<details className="admin-disclosure"><summary>Previous safe values</summary><pre>{JSON.stringify(r.oldValues,null,2)}</pre></details>}{r.newValues!=null&&<details className="admin-disclosure"><summary>New safe values</summary><pre>{JSON.stringify(r.newValues,null,2)}</pre></details>}</article>)}</div></>}
      {data.pages!=null&&data.pages>1&&<nav className="admin-panel-pagination" aria-label="Panel pages"><span>Page {page} of {data.pages}</span><div><button type="button" disabled={page===1||busy} onClick={()=>{setMessage('');setPaged(true);setPage(p=>p-1);}}>Previous page</button><button type="button" disabled={page>=data.pages||busy} onClick={()=>{setMessage('');setPaged(true);setPage(p=>p+1);}}>Next page</button></div></nav>}
    </>}
  </section>;
}
