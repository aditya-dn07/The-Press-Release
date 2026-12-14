"use client";
import {useEffect,useState} from 'react';
import Link from 'next/link';
import {request} from '@/lib/reader-client';
import {statuses,statusLabel,type Status} from '@/lib/releases';
type Queue={items:{id:string;title:string;status:Status;reviewEscalated:boolean;organisation:{name:string;verificationStatus:string};reviewAssignee:{name:string}|null;releaseVersionRows:{number:number}[]}[];total:number;page:number;pages:number};
export default function ReviewQueue(){
  const [query,setQuery]=useState(''),[data,setData]=useState<Queue|null>(null),[error,setError]=useState(''),[reload,setReload]=useState(0);
  useEffect(()=>{let active=true;request<Queue>('admin/releases?'+query).then(r=>{if(active){setData(r);setError('');}}).catch(()=>{if(active)setError('The review queue could not load. Retry to refresh it.');});return()=>{active=false;};},[query,reload]);
  return <section><h2>Review queue</h2><form className="archive-filters" onSubmit={e=>{e.preventDefault();const f=new FormData(e.currentTarget),p=new URLSearchParams();if(f.get('q'))p.set('q',String(f.get('q')));if(f.get('status'))p.set('status',String(f.get('status')));setData(null);setQuery(p.toString());}}>
    <label>Search submissions<input name="q" type="search" maxLength={160} placeholder="Title or company"/></label><label>Review status<select name="status"><option value="">All review statuses</option>{statuses.filter(s=>s!=='Draft').map(s=><option key={s} value={s}>{statusLabel[s]}</option>)}</select></label><button>Filter queue</button>
  </form>{error?<p role="alert">{error} <button onClick={()=>setReload(n=>n+1)}>Retry queue</button></p>:!data?<p role="status">Loading queue…</p>:<>
    <p>{data.total} submissions</p>{!data.items.length?<p>No submissions match these filters.</p>:<div className="table-scroll" tabIndex={0} role="region" aria-label="Review submissions"><table><caption className="sr-only">Review submissions</caption><thead><tr><th>Release</th><th>Company</th><th>Status</th><th>Reviewer</th></tr></thead><tbody>{data.items.map(r=><tr key={r.id}><td><Link prefetch={false} href={'/admin/releases/'+r.id}>{r.title}</Link><small>Version {r.releaseVersionRows[0]?.number??'Not available'}</small></td><td>{r.organisation.name}<small>{r.organisation.verificationStatus.replaceAll('_',' ')}</small></td><td><span className="status-chip">{statusLabel[r.status]}</span>{r.reviewEscalated&&<small>Escalated to Administrator</small>}</td><td>{r.reviewAssignee?.name??'Unassigned'}</td></tr>)}</tbody></table></div>}
    <nav className="reader-row" aria-label="Queue pages">{data.page>1&&<button onClick={()=>{const p=new URLSearchParams(query);p.set('page',String(data.page-1));setQuery(p.toString());}}>Previous page</button>}{data.page<data.pages&&<button onClick={()=>{const p=new URLSearchParams(query);p.set('page',String(data.page+1));setQuery(p.toString());}}>Next page</button>}</nav>
  </>}</section>;
}
