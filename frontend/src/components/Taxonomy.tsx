"use client";
import {useState} from 'react';
import {ConfirmDialog, Drawer} from './AdminUI';
import RichTextEditor,{formRich} from "./RichTextEditor";
import type {Rich} from "../../../backend/src/releases/format";
import Icon from './Icon';
import FieldLabel from "@/components/FieldLabel";

const kinds=['industry','region','city','topic','tag'] as const;
type Kind=typeof kinds[number];
type Term={id:string;name:string;slug:string;active:boolean;count:number;regionId?:string;description:string;descriptionRich?:Rich;seoTitle:string;seoDescription:string;icon:string;sortOrder:number};
export type Terms=Record<Kind,Term[]> & {slugEditing:boolean};
const labels={industry:'Industries',region:'Regions',city:'Cities',topic:'Categories (topics)',tag:'Tags'};
type Props={data:Terms;busy:boolean;error:string;act:(path:string,method:string,body:unknown,success?:string)=>Promise<unknown>};
function slugify(name:string){
  return name.normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').slice(0,120).replace(/^-|-$/g,'');
}
function Metadata({term}:{term?:Term}){
  return <>
    <RichTextEditor label="Description" profile="light" name="description" text={term?.description??""} value={term?.descriptionRich} limit={1000}/>
    <label>SEO title<input name="seoTitle" defaultValue={term?.seoTitle} maxLength={70}/></label>
    <label>SEO description<textarea name="seoDescription" defaultValue={term?.seoDescription} maxLength={170}/></label>
    <label>Icon<select name="icon" defaultValue={term?.icon}><option value="">No icon</option>
      {['building','book','location','layers','file','grid','archive'].map(i=><option key={i}>{i}</option>)}</select></label>
    <label><FieldLabel>Sort order</FieldLabel><input type="number" name="sortOrder" required min="0" max="1000000" defaultValue={term?.sortOrder??0}/></label>
    <label><input name="active" type="checkbox" defaultChecked={term?.active??true}/> Active in public directories and editor</label>
  </>;
}
function values(form:HTMLFormElement){
  const data=new FormData(form);
  return {...Object.fromEntries(data),descriptionRich:formRich(data,'description'),active:data.has('active'),sortOrder:Number(data.get('sortOrder'))};
}
export default function Taxonomy({data,busy,act,error}:Props){
  const [kind,setKind]=useState<Kind>('industry'),[slug,setSlug]=useState(''),[manual,setManual]=useState(false);
  const [edit,setEdit]=useState<{k:Kind;row:Term}|null>(null),[search,filter]=useState('');
  const [confirm,setConfirm]=useState<{k:Kind;row:Term;target?:Term}|null>(null);
  const [generation,reset]=useState(0);
  const path='admin/taxonomy';
  return <div className="admin-section-split admin-taxonomy-layout">
    <div className="admin-form-card"><h3>Add a category</h3>
      <form className="contact-fields" onSubmit={async e=>{
        e.preventDefault();const form=e.currentTarget;
        if(await act(path,'POST',values(form))){form.reset();reset(x=>x+1);setManual(false);setSlug('');setKind('industry');}
      }}>
        <label>Category type<select name="kind" value={kind} onChange={e=>setKind(e.target.value as Kind)}>{kinds.map(k=><option key={k} value={k}>{k==='topic'?'Category (topic)':k}</option>)}</select></label>
        <label><FieldLabel>Category name</FieldLabel><input name="name" required maxLength={120} placeholder="e.g. Technology" onChange={e=>{if(!manual)setSlug(slugify(e.target.value));}}/></label>
        <label><FieldLabel>Permanent slug</FieldLabel><input name="slug" value={slug} onChange={e=>{setManual(!!e.target.value);setSlug(e.target.value);}} pattern="[a-z0-9]+(-[a-z0-9]+)*" required maxLength={120}/></label>
        {kind==='city'&&<label><FieldLabel>Region for a new city</FieldLabel><select name="regionId" required><option value="">Choose a region</option>{data.region.map(r=><option key={r.id} value={r.id}>{r.name}</option>)}</select></label>}
        <Metadata key={generation}/><button disabled={busy}>Add category</button>
      </form>
    </div>
    <div className="admin-category-list">
      <label>Find a term<input type="search" value={search} onChange={e=>filter(e.target.value)}/></label>
      {kinds.map(k=>{
        const rows=data[k].filter(r=>(r.name+' '+r.slug).toLowerCase().includes(search.toLowerCase()));
        return <details className="admin-disclosure" key={k}><summary><span>{labels[k]}</span><span className="admin-count">{rows.length}</span></summary>
          {!rows.length&&<p>No matching terms.</p>}
          {rows.map(row=><form className="taxonomy-row" key={row.id+row.name} onSubmit={e=>{
            e.preventDefault();void act(path,'POST',{kind:k,id:row.id,slug:row.slug,name:new FormData(e.currentTarget).get('name')});
          }}>
            <label><FieldLabel>{row.slug} · {row.count} releases · {row.active?'Active':'Hidden'} {k==='city'&&data.region.find(r=>r.id===row.regionId)?.name}</FieldLabel>
              <input name="name" aria-label={'Name for '+row.slug} defaultValue={row.name} required maxLength={120}/></label>
            <div className="taxonomy-row-actions"><button disabled={busy}>Save category</button>
              <button type="button" disabled={busy} onClick={()=>setEdit({k,row})}>Details &amp; merge</button>
              {(['up','down'] as const).map(action=><button key={action} type="button"
                disabled={busy||row===data[k].at(action==='up'?0:-1)} onClick={()=>void act(path,'PATCH',{action,kind:k,id:row.id})}>Move {action}</button>)}
              <button type="button" className="admin-danger" disabled={busy} aria-label={'Delete category '+row.name} onClick={()=>setConfirm({k,row})}><Icon name="trash" size={16}/>Delete category</button>
            </div></form>)}
        </details>;
      })}
    </div>
    {edit&&<Drawer title={edit.row.name} onClose={()=>setEdit(null)}>
      {error&&<p role="alert">{error}</p>}
      <form className="contact-fields" onSubmit={async e=>{
        e.preventDefault();if(await act(path,'POST',{...values(e.currentTarget),kind:edit.k,id:edit.row.id}))setEdit(null);
      }}>
        <label><FieldLabel>Name</FieldLabel><input name="name" defaultValue={edit.row.name} maxLength={120} required/></label>
        <label><FieldLabel required={data.slugEditing}>Slug</FieldLabel><input name="slug" readOnly={!data.slugEditing} defaultValue={edit.row.slug} pattern="[a-z0-9]+(-[a-z0-9]+)*" maxLength={120} required/></label>
        <p>{data.slugEditing?'Old URLs will redirect to the new address.':'Existing slugs are locked to preserve public links.'}</p>
        <Metadata term={edit.row}/><button disabled={busy}>Save details</button>
      </form>
      <form className="contact-fields" onSubmit={e=>{
        e.preventDefault();const id=new FormData(e.currentTarget).get('target');
        const target=data[edit.k].find(t=>t.id===id);if(target)setConfirm({...edit,target});
      }}><label><FieldLabel>Merge into</FieldLabel><select name="target" required><option value="">Choose an active term</option>
        {data[edit.k].filter(t=>t.active&&t.id!==edit.row.id&&t.regionId===edit.row.regionId).map(t=><option key={t.id} value={t.id}>{t.name} ({t.slug})</option>)}
      </select></label><button disabled={busy} className="admin-danger">Merge terms</button></form>
    </Drawer>}
    {confirm&&<ConfirmDialog title={(confirm.target?'Merge ':'Delete ')+confirm.row.name+'?'} phrase={confirm.row.slug} onClose={()=>setConfirm(null)}
      onConfirm={async()=>{
        const {target,k,row}=confirm;
        if(target){if(await act(path,'PATCH',{kind:k,id:row.id,action:'merge',target:target.id},'Terms merged.'))setEdit(null);}
        else await act(path+'/'+k+'/'+row.id,'DELETE',{},'Category deleted. The server confirmed this change.');
      }}>
      <p>{confirm.target?'Move live links and follows to '+confirm.target.name+'. Submitted snapshots stay unchanged. This cannot be undone.':'This permanently removes an unused category. Linked terms are protected.'}</p>
    </ConfirmDialog>}
  </div>;
}
