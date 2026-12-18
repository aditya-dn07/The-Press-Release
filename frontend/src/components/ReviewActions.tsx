"use client";
import {useEffect,useState,useTransition} from 'react';
import {useRouter} from 'next/navigation';
import Link from 'next/link';
import {request} from '@/lib/reader-client';
import type {Status} from '@/lib/releases';
import FieldLabel from "@/components/FieldLabel";

type Reviewer = {id:string;name:string;status:string;staffAssignments:{role:string}[]};
type Props = {
  id:string; status:Status; revision:number; versionId:string; assigneeId:string|null;
  administrator:boolean; featured:boolean; userId:string; passwordOnlyAdmin:boolean; verified:boolean;
};
const checks = [
  ['accuracy','Factual and newsworthy content checked'],
  ['rights','Rights, attribution and media checked'],
  ['safety','Links and safety checked'],
  ['classification','Classification and organisation checked'],
];

export default function ReviewActions({id,status,revision,versionId,assigneeId,administrator,featured,userId,passwordOnlyAdmin,verified}:Props){
  const router=useRouter();
  const [outcome,setOutcome]=useState("changes");
  const [quote,setQuote]=useState("");
  const [message,setMessage]=useState('');
  const [saving,setBusy]=useState(false);
  const [refreshing,startRefresh]=useTransition();
  const busy=saving||refreshing;
  const [staff,setStaff]=useState<Reviewer[]>([]);
  const [staffError,setStaffError]=useState(false);
  const [checked,setChecked]=useState<string[]>([]);
  const reviewing=status==='InReview';
  const reviewable=reviewing||status==='Submitted'||status==='Resubmitted';

  useEffect(()=>{
    if(!administrator||!reviewable)return;
    let active=true;
    void request<{items:Reviewer[]}>('admin/staff').then(({items})=>{
      if(active)setStaff(items.filter(s=>s.id!==userId&&s.status==='active'&&s.staffAssignments.some(a=>['administrator','editor'].includes(a.role))));
    }).catch(()=>{if(active)setStaffError(true);});
    return()=>{active=false;};
  },[administrator,reviewable,userId]);

  async function act(name:string,body:unknown){
    if(busy)return;
    setBusy(true);
    setMessage('');
    try{
      await request('admin/releases/'+id+'/'+name,'POST',body);
      startRefresh(()=>router.refresh());
    }catch(e){setMessage((e as Error).message);}
    finally{setBusy(false);}
  }

  return <aside className="review-actions" id="review-actions" tabIndex={-1}>
    <header className="admin-review-action-heading">
      <h3>Review actions</h3>
      {reviewable&&<p>{reviewing
        ? 'Check this version before approval. Publishing is a separate step.'
        : 'Start the review to unlock approval, feedback and rejection.'}</p>}
      {status==='ChangesRequested'&&<p>Waiting for the publisher to resubmit the revised article.</p>}
      {status==='Draft'&&<p>The publisher must submit this draft before review.</p>}
      {status==='Approved'&&!administrator&&<p>An administrator can publish this approved article.</p>}
    </header>
    {message&&<p role="alert">{message}</p>}
    {reviewing&&<>
      <form className="contact-fields" onSubmit={e=>{
        e.preventDefault();
        if(!verified||checked.length!==checks.length||!window.confirm('Approve this exact submitted version? It will stay private until published.'))return;
        void act('decide',{revision,versionId,action:'approve',comment:new FormData(e.currentTarget).get('comment'),
          checklist:Object.fromEntries(checks.map(([key])=>[key,checked.includes(key)]))});
      }}>
        <fieldset>
          <legend>Review checklist</legend>
          {checks.map(([key,label])=><label className="check-field" key={key}>
            <input type="checkbox" name={key} required checked={checked.includes(key)}
              onChange={e=>setChecked(e.target.checked?[...checked,key]:checked.filter(item=>item!==key))}/>
            <FieldLabel>{label}</FieldLabel>
          </label>)}
        </fieldset>
        <label>Approval note for publisher (optional)<textarea name="comment" maxLength={2000} rows={2}/></label>
        <p id="approval-requirements" aria-live="polite">{!verified?'The organisation must be verified before approval.':
          checked.length===checks.length?'All checks complete. Ready for approval.':
          checked.length+' of '+checks.length+' checks complete. Complete all four to approve.'}</p>
        <button type="submit" aria-describedby="approval-requirements" disabled={busy||!verified||checked.length!==checks.length}>Approve article</button>
      </form>
      <form className="contact-fields" onSubmit={e=>{
        e.preventDefault();
        const f=new FormData(e.currentTarget);
        const replacement=f.get('replacement');
        void act('decide',{revision,versionId,action:f.get('action'),comment:f.get('comment'),
          ...(outcome==='changes'&&(quote||replacement)?{suggestion:{quote,replacement}}:{})});
      }}>
        <h3>Other decisions</h3>
        <label>Review outcome<select name="action" value={outcome} onChange={e=>setOutcome(e.target.value)}><option value="changes">Request changes</option><option value="reject">Reject release</option><option value="comment">Add internal note</option><option value="escalate">Escalate to Administrator</option></select></label>
        {outcome==="changes"&&<details className="rich-suggestion"><summary>Suggest an inline edit</summary>
          <p>Select a unique passage in the story or type it here. The publisher decides whether to apply your edit.</p>
          <button type="button" onMouseDown={e=>e.preventDefault()} onClick={()=>{
            const selection=window.getSelection()?.toString().trim()??"";
            if(selection)setQuote(selection);
          }}>Use selected passage</button>
          <label>Quoted passage<input maxLength={500} value={quote} onChange={e=>setQuote(e.target.value)}/></label>
          <label><FieldLabel required={!!quote}>Suggested replacement</FieldLabel><input maxLength={500} name="replacement" required={!!quote}/></label>
        </details>}
        <label>Reason template<select defaultValue="" onChange={e=>{
          const field=e.currentTarget.form?.elements.namedItem("comment") as HTMLTextAreaElement;
          if(e.target.value)field.value=[field.value,e.target.value].filter(Boolean).join("\n");
          e.target.value="";field.focus();
        }}><option value="">Add a reason</option>
          <option>Please provide a source for the main factual claims.</option>
          <option>Please confirm publication rights for all included media.</option>
          <option>Please revise promotional wording to focus on the news.</option>
          <option>The submission falls outside our editorial guidelines.</option>
        </select></label><Link href="/editorial-guidelines" target="_blank">Read editorial guidelines</Link>
        <label><FieldLabel>Review comment or reason</FieldLabel><textarea name="comment" required minLength={10} maxLength={2000} rows={4}/></label>
        <p>Publishers see reasons for changes or rejection. Notes and escalations stay private.</p>
        <button disabled={busy}>Record review decision</button>
      </form>
    </>}
    {reviewable&&(!reviewing||administrator)&&<form className="contact-fields" onSubmit={e=>{
      e.preventDefault();
      void act('assign',{revision,assigneeId:administrator?new FormData(e.currentTarget).get('assigneeId'):userId});
    }}>
      {administrator&&<label><FieldLabel>Assigned reviewer</FieldLabel>
        <select name="assigneeId" required defaultValue={assigneeId??userId}>
          <option value={userId}>Myself</option>
          {assigneeId&&assigneeId!==userId&&!staff.some(s=>s.id===assigneeId)&&<option value={assigneeId}>Current reviewer</option>}
          {staff.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
      </label>}
      {staffError&&<p>Other reviewers could not be loaded. Reload to retry.</p>}
      <button type="submit" disabled={busy}>{reviewing?'Update assignment':'Start review'}</button>
    </form>}
    {administrator&&['Approved','Scheduled'].includes(status)&&<>
      <h3>Publication</h3><p>Only the approved version can publish.</p><button disabled={busy} onClick={()=>{if(window.confirm('Publish the approved version on the public website now?'))void act('publish',{revision});}}>Publish now</button>
      <form className="contact-fields" onSubmit={e=>{e.preventDefault();const f=new FormData(e.currentTarget);void act('schedule',{revision,at:f.get('at'),timezone:f.get('timezone')});}}><label><FieldLabel>Publication time with UTC offset</FieldLabel><input name="at" required placeholder="2027-01-15T09:00:00+13:00" maxLength={40}/></label><label><FieldLabel>IANA timezone</FieldLabel><input name="timezone" required defaultValue="Pacific/Auckland" maxLength={100}/></label><p>Include seconds and an explicit offset. During a repeated clock hour, the offset selects which occurrence.</p><button disabled={busy}>{status==='Scheduled'?'Reschedule publication':'Schedule publication'}</button></form>
      {status==='Scheduled'&&<button disabled={busy} onClick={()=>void act('cancel',{revision})}>Cancel schedule</button>}
      <form className="contact-fields" onSubmit={e=>{e.preventDefault();void act('decide',{revision,versionId,action:'reopen',comment:new FormData(e.currentTarget).get('reason')});}}><label><FieldLabel>Reason to revoke approval</FieldLabel><textarea name="reason" required minLength={10} maxLength={2000}/></label><button disabled={busy}>Revoke approval and reopen review</button></form>
    </>}
    {administrator&&status==='Published'&&<><h3>Published release controls</h3><form className="contact-fields" onSubmit={e=>{e.preventDefault();if(window.confirm('Withdraw this release from all public pages and feeds?'))void act('withdraw',{revision,reason:new FormData(e.currentTarget).get('reason')});}}><label><FieldLabel>Withdrawal reason</FieldLabel><textarea name="reason" required minLength={10} maxLength={2000}/></label><button disabled={busy}>Withdraw release</button></form><form key={String(featured)} className="contact-fields" onSubmit={async e=>{e.preventDefault();const f=new FormData(e.currentTarget);setBusy(true);try{await request('admin/releases/'+id+'/feature','PATCH',{featured:f.get('featured')==='on',reason:f.get('reason')});setMessage('Featured selection saved.');router.refresh();}catch(e){setMessage((e as Error).message);}finally{setBusy(false);}}}><label className="check-field"><input type="checkbox" name="featured" defaultChecked={featured}/>Include in featured releases</label><label><FieldLabel>Curation reason</FieldLabel><textarea name="reason" required minLength={10} maxLength={2000}/></label><button disabled={busy}>Save featured selection</button></form></>}
    <button type="button" disabled={busy} onClick={()=>router.refresh()}>Reload current status</button>
    {!passwordOnlyAdmin&&<p><Link href="/admin/security">Verify MFA again</Link></p>}
  </aside>;
}
