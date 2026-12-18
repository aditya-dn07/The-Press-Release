"use client";
import {useState} from 'react';
import {useAssurance} from './Assurance';
import {Toast,Pagination,ConfirmDialog} from './AdminUI';
import FieldLabel from "@/components/FieldLabel";

type Stats={period:string;timing:{reviews:number;hours:number|null};rows:{kind:string;label:string;count:number}[]};
type Recipient={id:string;email:string;consented:string;notice:string;name:string;createdAt:string;status:string;body:string};
type Results={items:Recipient[];page:number;pages:number};
type Cell=string|number|null;
function csv(name:string,rows:Cell[][]){
  function cell(value:Cell){
    const str=String(value??''),safe=/^[\s\uFEFF]*[=+@-]/.test(str)?"'"+str:str;
    return '"'+safe.replaceAll('"','""')+'"';
  }
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob(['\uFEFF'+rows.map(row=>row.map(cell).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}));
  a.download=name+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
}
const nz=(date:string)=>new Date(date).toLocaleString('en-NZ',{timeZone:'Pacific/Auckland'});

export function Reports({initial}:{initial:Stats}){
  const {assured,modal}=useAssurance();
  const [stats,setStats]=useState(initial),[busy,setBusy]=useState(false),[error,setError]=useState(''),[message,setMessage]=useState('');
  const counts=stats.rows.filter(r=>r.kind==='period').sort((a,b)=>b.label.localeCompare(a.label));
  return <section className="admin-panel admin-section-panel" id="reports">
    {modal}
    <form className="contact-fields admin-form-card" onSubmit={async e=>{
      e.preventDefault();setBusy(true);setError('');setMessage('');
      const params=new URLSearchParams();new FormData(e.currentTarget).forEach((v,k)=>{if(v)params.set(k,String(v));});
      try{setStats(await assured('admin/reports?'+params));setMessage('Report updated.');}
      catch(err){setError((err as Error).message);}finally{setBusy(false);}
    }}><div className="desk-grid">
      <label>Group by<select name="period" defaultValue={stats.period}><option value="day">Day</option><option value="month">Month</option><option value="year">Year</option></select></label>
      <label>From<input type="date" name="from"/></label><label>Through<input type="date" name="to"/></label></div>
      <p>Dates are inclusive in New Zealand time. Counts use publication receipts, including later withdrawals. Reviews measure time to first decision on each submitted version. Demo material is excluded.</p>
      <div className="reader-row"><button disabled={busy}>Update report</button>
      <button type="button" disabled={busy} onClick={()=>{csv('publication-report',[['Measure','Group','Value'],...stats.rows.map(r=>[r.kind,r.label,r.count]),['Reviews','First decisions',stats.timing.reviews],['Mean turnaround','Hours',stats.timing.hours]]);setMessage('CSV prepared.');}}>Export CSV</button></div>
      <Toast error={!!error}>{error||(busy?'Updating…':message)}</Toast>
    </form>
    <div className="metrics-grid admin-reader-metrics">{[['Published',counts.reduce((sum,r)=>sum+r.count,0)],['First decisions',stats.timing.reviews],['Mean review time',stats.timing.hours===null?'—':stats.timing.hours+' h']].map(([label,count])=><div className="metric" key={label}><span>{label}</span><strong>{count}</strong></div>)}</div>
    <div className="desk-grid desk-report">{[['period','Published by '+stats.period],['industry','Top industries'],['location','Top regions']].map(([kind,title])=>{
      const rows=kind==='period'?counts:stats.rows.filter(r=>r.kind===kind).slice(0,10),max=Math.max(1,...rows.map(r=>r.count));
      return <section key={kind} className="admin-form-card"><h2>{title}</h2>
        {!rows.length&&<p>No publications in this period.</p>}
        {rows.map(row=><div key={row.label}><span>{row.label}</span><strong>{row.count}</strong><meter aria-label={row.label} min={0} max={max} value={row.count}/></div>)}
      </section>;
    })}</div>
  </section>;
}
export function Audience({inbox=false}:{inbox?:boolean}){
  const {assured,modal}=useAssurance();
  const [results,setResults]=useState<Results|null>(null),[reason,setReason]=useState(''),[q,setQ]=useState(''),[target,setTarget]=useState<Recipient|null>(null);
  const [busy,setBusy]=useState(false),[message,setMessage]=useState(''),[error,setError]=useState('');
  async function view(page:number,action?:{id:string;status:string}){
    setBusy(true);setMessage('');setError('');
    try{
      if(action&&!inbox)await assured('admin/subscribers/unsubscribe','POST',{id:action.id,reason});
      setResults(await assured(inbox?'admin/inbox':'admin/subscribers','POST',inbox?{page,reason,change:action}:{page,reason,q}));
      setMessage(action?'Change recorded.':'Access recorded.');
    }catch(e){setError((e as Error).message);}finally{setBusy(false);}
  }
  async function download(){
    setBusy(true);setError('');setMessage('');
    try{
      const rows=new Map<string,Recipient>();
      for(let page=1;;page++){
        const data=await assured<Results>('admin/subscribers','POST',{reason,q,page,export:true});
        data.items.forEach(item=>rows.set(item.id,item));
        if(page>=data.pages)break;
      }
      csv('newsletter-consent',[['Email','Consent timestamp (UTC)','Notice version'],...Array.from(rows.values(),r=>[r.email,r.consented,r.notice])]);
      setMessage('CSV prepared for '+rows.size+' subscribers.');
    }catch(e){setError((e as Error).message);}finally{setBusy(false);}
  }
  return <section id="access" className="admin-panel admin-section-panel">{modal}
    <div className="admin-form-card"><h2>{inbox?'Local contact mail':'Newsletter consent'}</h2>
      <p>{inbox?'Only contact messages in the local outbox are shown. Reply opens your mail app. Mark replied after sending.':'Only active, verified accounts with recorded newsletter consent are included. Access and downloads are audited.'}</p>
      <form className="contact-fields" onSubmit={e=>{e.preventDefault();void view(1);}}>
        {!inbox&&<label>Filter email<input type="search" value={q} maxLength={120} disabled={busy} onChange={e=>{setQ(e.target.value);setResults(null);}}/></label>}
        <label><FieldLabel>Operational reason</FieldLabel><input required minLength={10} maxLength={2000} disabled={busy} value={reason} onChange={e=>{setReason(e.target.value);setResults(null);}}/></label>
        <div className="reader-row"><button disabled={busy}>{inbox?'Open inbox':'View subscribers'}</button>
          {results&&!inbox&&<button type="button" disabled={busy} onClick={download}>Export CSV</button>}</div>
        <Toast error={!!error}>{error||(busy?'Working…':message)}</Toast>
      </form>
    </div>
    {results&&<fieldset className="desk-fields" disabled={busy}>
      {!results.items.length&&<p>No matching records.</p>}
      {results.items.map(r=><article key={r.id} className="workspace-card admin-record">
        <h3>{inbox?r.name:r.email}</h3>
        {inbox?<><p>{r.email} · {nz(r.createdAt)} · {r.status}</p><p className="plain-copy">{r.body}</p>
          <div className="reader-row"><a href={'mailto:'+encodeURIComponent(r.email)}>Reply by email</a>
            {['new','replied','closed'].map(status=><button key={status} disabled={status===r.status} onClick={()=>void view(results.page,{id:r.id,status})}>Mark {status}</button>)}</div></>:
          <><p>Consent recorded {nz(r.consented)} NZ · {r.notice}</p><button className="admin-danger" onClick={()=>setTarget(r)}>Unsubscribe</button></>}
      </article>)}
      {results.pages>1&&<Pagination page={results.page} pages={results.pages} onChange={p=>void view(p)}/>}
    </fieldset>}
    {target&&<ConfirmDialog title="Unsubscribe from newsletter" phrase={target.email} onClose={()=>setTarget(null)} onConfirm={()=>void view(1,{id:target.id,status:'unsubscribe'})}><p>Record the request to stop newsletter delivery for this address.</p></ConfirmDialog>}
  </section>;
}
