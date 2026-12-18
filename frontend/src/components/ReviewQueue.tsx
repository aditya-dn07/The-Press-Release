"use client";
import {useEffect,useRef,useState} from 'react';
import Link from 'next/link';
import {DataTable, Skeleton, StatusPill} from './AdminUI';
import QueueAge from "./QueueAge";
import Icon from './Icon';
import {ApiError,request} from '@/lib/reader-client';
import {rateLimitMessage} from '@/lib/retry-after';
import {statuses,statusLabel,type Status} from '@/lib/releases';
export type Queue={items:{id:string;revision:number;slug:string;title:string;status:Status;reviewEscalated:boolean;organisation:{name:string;verificationStatus:string};reviewAssignee:{name:string}|null;releaseVersionRows:{number:number;submittedAt:string}[]}[];total:number;page:number;pages:number};
export default function ReviewQueue({initialStatus='',initialSearch='',preview=false,administrator=false,initial}:{initial?:Queue;initialStatus?:Status|'';initialSearch?:string;preview?:boolean;administrator?:boolean}){
  const [query,setQuery]=useState(()=>{const p=new URLSearchParams();if(initialStatus)p.set('status',initialStatus);if(initialSearch)p.set('q',initialSearch);return p.toString();}),[data,setData]=useState<Queue|null>(initial??null),[error,setError]=useState(''),[reload,setReload]=useState(0);
  const nextRead=useRef(0),limitedUntil=useRef(0);
  useEffect(()=>{
    let active=true,loading=false;
    async function load(manual=false){
      if(!active||loading||Date.now()<limitedUntil.current||(!manual&&Date.now()<nextRead.current))return;
      loading=true;
      nextRead.current=Date.now()+2000;
      try{
        const result=await request<Queue>('admin/releases?'+query);
        if(active){setData(result);setError('');}
      }catch(error){if(active){
        if(error instanceof ApiError&&error.status===429){
          limitedUntil.current=Date.now()+(error.retryAfter??15000);
          setError(rateLimitMessage(error.retryAfter));
        }else{
          setData(null);
          setError('The review queue could not load. Retry to refresh it.');
        }
      }}
      finally{loading=false;}
    }
    if(!initial||reload>0)void load(true);
    const refreshVisible=()=>{if(!document.hidden)void load();};
    const timer=preview?undefined:window.setInterval(refreshVisible,15000);
    window.addEventListener("focus",refreshVisible);
    document.addEventListener("visibilitychange",refreshVisible);
    return ()=>{
      active=false;
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange",refreshVisible);
      window.removeEventListener("focus",refreshVisible);
    };
  },[query,reload,preview,initial]);
  const [message,show]=useState(''),[busy,setBusy]=useState(false);
  async function bulk(rows:Queue['items'],feature:boolean){
    setBusy(true);let completed=0;
    for(const row of rows){
      try{await request('admin/releases/'+row.id+'/feature','PATCH',{featured:feature,reason:'Homepage bulk selection'});completed++;}catch{break;}
    }
    show(completed===rows.length?'Saved '+completed+' selections.':'Stopped after '+completed+' of '+rows.length+'. Refresh and check status before retrying.');
    setBusy(false);update(query);
  }
  function update(next:string){
    if(Date.now()<limitedUntil.current){setError(rateLimitMessage(limitedUntil.current-Date.now()));return;}
    setError('');if(next!==query)setData(null);setQuery(next);setReload(n=>n+1);
  }
  const filters=new URLSearchParams(query),search=filters.get("q");
  return <section className="admin-queue" id="review-queue">
    <div className="admin-queue-heading"><div><h2>Review queue</h2><p>Manage submissions, review decisions and publication.</p></div>
      {!preview&&<button type="button" disabled={busy} onClick={()=>update(query)}>Refresh queue</button>}
    </div>
    {!preview&&<p className="queue-submission-note">
      The publisher owner must submit a draft before it appears here. Saving edits keeps it with the publisher.
      {administrator&&<> <Link prefetch={false} href={"/admin/review?status=Draft"+(search?"&q="+encodeURIComponent(search):"")}>View drafts awaiting submission</Link></>}
    </p>}
    {message&&<p role="status">{message}</p>}
    {error&&<p role="alert">{error} <button onClick={()=>update(query)}>Retry queue</button></p>}
    {!data?(error?null:<Skeleton label="Loading queue…"/>):<>
      <DataTable key={reload} title="Review submissions" unit="submissions" empty="No submissions match these filters."
        data={data} query={query} onQuery={update} preview={preview?6:undefined}
        bulk={!preview&&administrator?rows=>rows.every(r=>r.status==='Published')?<><button disabled={busy} onClick={()=>void bulk(rows,true)}>Feature {rows.length}</button><button disabled={busy} onClick={()=>void bulk(rows,false)}>Unfeature {rows.length}</button></>:<span>Select only published releases for curation.</span>:undefined}
        searchLabel="Search submissions" submitLabel="Filter queue" filters={
          <><label>Review status<select name="status" defaultValue={filters.get('status')??''}>
            <option value="">All review statuses</option>{statuses.filter(s=>s!=='Draft').map(s=><option key={s} value={s}>{statusLabel[s]}</option>)}
          </select></label>
          {!preview&&[['publisher','Organisation'],['industry','Industry'],['location','Region or city'],['reviewer','Reviewer'],['from','Updated from (UTC)'],['to','Updated to (UTC)']].map(([key,label])=>
            <label key={key}>{label}<input type={key==='from'||key==='to'?'date':'search'} name={key} maxLength={120} defaultValue={filters.get(key)??''}/></label>)}</>
        } columns={[
          {label:'Release',sort:'title',cell:r=><><Link prefetch={false} href={'/admin/releases/'+r.slug}>{r.title}</Link><small>Version {r.releaseVersionRows[0]?.number??'Not available'}</small>{['Submitted','InReview','Resubmitted'].includes(r.status)&&<QueueAge submitted={r.releaseVersionRows[0]?.submittedAt}/>} </>},
          {label:'Company',cell:r=><>{r.organisation.name}<small>{r.organisation.verificationStatus.replaceAll('_',' ')}</small></>},
          {label:'Status',sort:'status',cell:r=><><StatusPill state={r.status}>{statusLabel[r.status]}</StatusPill>{r.reviewEscalated&&<small>Escalated to Administrator</small>}</>},
          {label:'Reviewer',cell:r=>r.reviewAssignee?.name??'Unassigned'},
        ]}/>
      {preview&&<nav className="reader-row" aria-label="Queue pages"><span className="admin-queue-preview-count">Showing {Math.min(data.items.length,6)} of {data.total}</span><Link prefetch={false} href={'/admin/review'+(query?'?'+query:'')}>View all submissions <Icon name="arrow" size={16}/></Link></nav>}
    </>}
  </section>;
}
