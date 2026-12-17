"use client";
import {useEffect,useState} from 'react';
import Link from 'next/link';
import {DataTable, Skeleton, StatusPill} from './AdminUI';
import Icon from './Icon';
import {request} from '@/lib/reader-client';
import {statuses,statusLabel,type Status} from '@/lib/releases';
type Queue={items:{id:string;slug:string;title:string;status:Status;reviewEscalated:boolean;organisation:{name:string;verificationStatus:string};reviewAssignee:{name:string}|null;releaseVersionRows:{number:number}[]}[];total:number;page:number;pages:number};
export default function ReviewQueue({initialStatus='',initialSearch='',preview=false}:{initialStatus?:Status|'';initialSearch?:string;preview?:boolean}){
  const [query,setQuery]=useState(()=>{const p=new URLSearchParams();if(initialStatus)p.set('status',initialStatus);if(initialSearch)p.set('q',initialSearch);return p.toString();}),[data,setData]=useState<Queue|null>(null),[error,setError]=useState(''),[reload,setReload]=useState(0);
  useEffect(()=>{let active=true;request<Queue>('admin/releases?'+query).then(r=>{if(active){setData(r);setError('');}}).catch(()=>{if(active)setError('The review queue could not load. Retry to refresh it.');});return()=>{active=false;};},[query,reload]);
  function update(next:string){setError('');setData(null);setQuery(next);setReload(n=>n+1);}
  return <section className="admin-queue" id="review-queue">
    <div className="admin-queue-heading"><div><h2>Review queue</h2><p>Manage submissions, review decisions and publication.</p></div></div>
    {error?<p role="alert">{error} <button onClick={()=>update(query)}>Retry queue</button></p>:!data?<Skeleton label="Loading queue…"/>:<>
      <DataTable title="Review submissions" unit="submissions" empty="No submissions match these filters."
        data={data} query={query} onQuery={update} preview={preview?6:undefined}
        searchLabel="Search submissions" submitLabel="Filter queue" filters={
          <label>Review status<select name="status" defaultValue={new URLSearchParams(query).get('status')??''}>
            <option value="">All review statuses</option>{statuses.filter(s=>s!=='Draft').map(s=><option key={s} value={s}>{statusLabel[s]}</option>)}
          </select></label>
        } columns={[
          {label:'Release',sort:'title',cell:r=><><Link prefetch={false} href={'/admin/releases/'+r.slug}>{r.title}</Link><small>Version {r.releaseVersionRows[0]?.number??'Not available'}</small></>},
          {label:'Company',cell:r=><>{r.organisation.name}<small>{r.organisation.verificationStatus.replaceAll('_',' ')}</small></>},
          {label:'Status',sort:'status',cell:r=><><StatusPill state={r.status}>{statusLabel[r.status]}</StatusPill>{r.reviewEscalated&&<small>Escalated to Administrator</small>}</>},
          {label:'Reviewer',cell:r=>r.reviewAssignee?.name??'Unassigned'},
        ]}/>
      {preview&&<nav className="reader-row" aria-label="Queue pages"><span className="admin-queue-preview-count">Showing {Math.min(data.items.length,6)} of {data.total}</span><Link prefetch={false} href={'/admin/review'+(query?'?'+query:'')}>View all submissions <Icon name="arrow" size={16}/></Link></nav>}
    </>}
  </section>;
}
