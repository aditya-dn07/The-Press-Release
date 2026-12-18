"use client";
import {useCms} from "@/lib/cms-media";
import {useState} from 'react';
import Link from 'next/link';
import {defaults,pages,type Site,type Copy,type Revision} from '@/lib/content';
import {request} from '@/lib/reader-client';
import {ConfirmDialog,Modal,Toast} from './AdminUI';
import RichTextEditor from "./RichTextEditor";
import PublishedCopy from './PublishedCopy';
import FieldLabel from "@/components/FieldLabel";

type Selection=keyof typeof pages|'settings';
type Draft=Site|Copy;
function Order<T>({index,list,onChange}:{index:number;list:T[];onChange:(next:T[])=>void}){
  function move(offset:number){
    const next=list.slice();
    next.splice(index+offset,0,...next.splice(index,1));
    onChange(next);
  }
  return <div className="reader-row">
    <button type="button" disabled={!index} onClick={()=>move(-1)}>Move up</button>
    <button type="button" disabled={index===list.length-1} onClick={()=>move(1)}>Move down</button>
    <button type="button" className="admin-danger" onClick={()=>onChange(list.filter((_,i)=>i!==index))}>Remove</button>
  </div>;
}
function Questions({copy,change,busy}:{busy:boolean;copy:Copy;change:(next:Copy)=>void}){
  function edit(run:(value:Copy)=>void){const next=structuredClone(copy);run(next);change(next);}
  return <><h3>Frequently asked questions</h3>
    {copy.groups.map((group,i)=><fieldset key={i} className="desk-nested"><legend>Category {i+1}</legend>
      <label><FieldLabel>Category name</FieldLabel><input value={group.name} maxLength={100} required onChange={e=>edit(d=>d.groups[i].name=e.target.value)}/></label>
      <Order index={i} list={copy.groups} onChange={groups=>change({...copy,groups})}/>
      {group.questions.map((q,j)=><fieldset key={j} className="desk-nested"><legend>Question {j+1}</legend>
        <label><FieldLabel>Question</FieldLabel><input required maxLength={250} value={q.question} onChange={e=>edit(d=>d.groups[i].questions[j].question=e.target.value)}/></label>
        <RichTextEditor disabled={busy} label="Answer" required profile="page" limit={2500} text={q.answer} value={q.answerRich}
          onChange={(answer,answerRich)=>edit(d=>{d.groups[i].questions[j]={...q,answer,answerRich};})}/>
        <Order index={j} list={group.questions} onChange={qs=>edit(d=>d.groups[i].questions=qs)}/>
      </fieldset>)}
      {!group.questions.length&&<p>Each category needs a question.</p>}
      <button type="button" onClick={()=>edit(d=>d.groups[i].questions.push({question:'',answer:''}))}>Add question</button>
    </fieldset>)}
    <button type="button" onClick={()=>edit(d=>d.groups.push({name:'',questions:[{question:'',answer:''}]}))}>Add FAQ category</button>
  </>;
}
function SiteFields({value,change}:{value:Site;change:(next:Site)=>void}){
  const fields=[['name','Site name',80],['description','Default meta description',250],['logo','Logo path',200],['favicon','Favicon path',200],['og','Default social image path',200],['contact','Public contact email',254],['banner','Maintenance banner',300]] as const;
  return <><h3>Brand and contact</h3><p>Use files already available in /assets/ for the logo, icon and social image. The public address appears in the footer. Mail routing is configured separately.</p>
    <div className="desk-grid">{fields.map(([key,label,max])=>{
      const required=!['contact','banner','og'].includes(key);
      return <label key={key}><FieldLabel required={required}>{label}</FieldLabel>
        <input type={key==='contact'?'email':'text'} value={value[key]} maxLength={max} required={required} onChange={e=>change({...value,[key]:e.target.value})}/>
      </label>;
    })}</div>
    <h3>Search engines</h3>
    <label className="check-field"><input type="checkbox" checked={value.index} onChange={e=>change({...value,index:e.target.checked})}/>Allow indexing</label>
    <label className="check-field"><input type="checkbox" checked={value.sitemap} onChange={e=>change({...value,sitemap:e.target.checked})}/>Publish sitemap</label>
    {(['social','footer'] as const).map(key=><fieldset key={key} className="desk-nested"><legend>{key==='social'?'Social profiles':'Additional footer links'}</legend>
      {value[key].map((l,i)=><div key={i} className="desk-grid">{(['label','href'] as const).map(k=><label key={k}><FieldLabel>{k==='label'?'Link text':'HTTPS URL or site path'}</FieldLabel>
        <input required value={l[k]} maxLength={k==='label'?60:400} onChange={e=>change({...value,[key]:value[key].map((old,j)=>i===j?{...l,[k]:e.target.value}:old)})}/>
      </label>)}<Order index={i} list={value[key]} onChange={list=>change({...value,[key]:list})}/></div>)}
      <button type="button" onClick={()=>change({...value,[key]:[...value[key],{label:'',href:''}]})}>Add {key} link</button>
    </fieldset>)}
  </>;
}
export default function ContentDesk({name,initial}:{name:Selection;initial:Revision<Draft>}){
  const library=useCms();
  const empty:Draft=name==='settings'?defaults:{title:pages[name],body:'',intro:'',groups:[]};
  const [doc,setDoc]=useState(initial),[value,setValue]=useState<Draft>(initial.value??empty);
  const [restoring,setRestoring]=useState(false);
  const [preview,setPreview]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState(''),[message,setMessage]=useState('');
  async function save(publish:boolean,restoreOriginal=false){
    setBusy(true);setMessage('');setError('');
    try{
      const change=restoreOriginal?{restoreOriginal:true}:{value,imageRevisions:library?.revisions};
      const result=await request<Revision<Draft>>('admin/pages/'+name,'PATCH',{revision:doc.revision,published:doc.published,publish,...change});
      setDoc(result);setValue(result.value??empty);setMessage(restoreOriginal?'Original site copy restored.':publish?'Published revision '+result.published+'.':'Draft saved. Public content is unchanged.');
    }catch(e){setError((e as Error).message+' Check the fields. If another editor published changes, reload before saving.');}finally{setBusy(false);}
  }
  return <section id="content-editor" className="admin-panel admin-section-panel">
    {name!=='settings'&&<nav aria-label="Editable pages" className="desk-pills">{Object.entries(pages).map(([key,label])=>
      <Link key={key} href={'/admin/pages?page='+key} aria-current={key===name?'page':undefined}>{label}</Link>)}</nav>}
    <header className="admin-section-heading"><div><h2>{name==='settings'?'Site identity':pages[name]}</h2>
      <p>Draft {doc.revision} · {doc.usingOriginal?'Using the original site copy':'Published revision '+doc.published}</p></div>
      <Link target="_blank" rel="noopener" href={name==='settings'?'/':name==='guidelines'?'/editorial-guidelines':'/'+name}>View live page</Link>
    </header>
    {!doc.canPublish&&<p className="admin-inline-note">Publishing is locked pending owner approval. You can still prepare and preview a draft.</p>}
    <form className="contact-fields admin-form-card" onSubmit={e=>{e.preventDefault();void save((e.nativeEvent as SubmitEvent).submitter?.getAttribute('value')==='publish');}}>
      <fieldset className="desk-fields" disabled={busy}>
      {'name' in value?<SiteFields value={value} change={setValue}/>:<>
        {name!=='guidelines'&&<><label><FieldLabel>Page title</FieldLabel><input required minLength={2} maxLength={150} value={value.title} onChange={e=>setValue({...value,title:e.target.value})}/></label>
        <label>Introduction<textarea rows={2} maxLength={400} value={value.intro} onChange={e=>setValue({...value,intro:e.target.value})}/></label></>}
        <RichTextEditor label="Page content" disabled={busy} profile="page" limit={name==='guidelines'?20000:30000}
          text={value.body} value={value.bodyRich} onChange={(body,bodyRich)=>setValue({...value,body,bodyRich})}/>
        <p>Publishing replaces the current public copy.</p>
        {name==='faqs'&&<Questions busy={busy} copy={value} change={setValue}/>}
      </>}
      <div className="reader-row"><button>Save draft</button><button type="button" onClick={()=>setPreview(true)}>Preview</button>
        <button value="publish" disabled={!doc.canPublish}>{name==='settings'?'Publish settings':'Publish page'}</button></div>
      </fieldset>
      <Toast error={!!error}>{error||(busy?'Saving…':message)}</Toast>
    </form>
    {doc.canRestoreOriginal&&<div className="reader-row">
      <button type="button" disabled={busy||value!==doc.value} onClick={()=>setRestoring(true)}>Restore original site copy</button>
      {value!==doc.value&&<span>Reload without unsaved edits before restoring the original.</span>}
    </div>}
    {restoring&&<ConfirmDialog title="Restore original site copy" phrase="RESTORE" onClose={()=>setRestoring(false)} onConfirm={()=>void save(true,true)}>
      <p>This publishes the built-in page immediately and clears the matching draft. Your published revisions and their images will stay in history.</p>
    </ConfirmDialog>}
    <details className="admin-disclosure"><summary>Published revision history</summary>
      {doc.history.length?doc.history.map(h=><div className="reader-row" key={h.revision}><span>Revision {h.revision} · {h.date.slice(0,10)}</span>
        {h.images&&h.value&&!("name" in h.value)&&<details><summary>View saved copy</summary><PublishedCopy value={{...h.value,images:h.images}}/></details>}
        {h.value?<button type="button" disabled={busy} onClick={()=>{if(h.value)setValue(h.value);setMessage('Revision loaded into the editor. Review before saving.');}}>Load revision {h.revision}</button>:<span>Original site copy</span>}</div>):<p>No published revisions yet.</p>}
    </details>
    {preview&&<Modal title="Preview" onClose={()=>setPreview(false)}>
      {'name' in value?<><div className="site-notice">{value.banner||value.name}</div><h3>{value.name}</h3><p>{value.description}</p><p>{value.contact}</p>{[...value.social,...value.footer].map((l,i)=><p key={i}>{l.label} · {l.href}</p>)}</>:<><h2>{value.title}</h2><p>{value.intro}</p><PublishedCopy value={{...value,images:library?.images}}/></>}
    </Modal>}
  </section>;
}
