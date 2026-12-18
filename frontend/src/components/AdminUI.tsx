"use client";
import { useLayoutEffect, useId, useRef, useState, type ReactNode } from "react";
import AdminIcon from "./AdminIcon";
import FieldLabel from "./FieldLabel";

type Content = {children: ReactNode};

export function StatusPill({state, children}:{state:string} & Content) {
  return <span className="status-chip" data-status={state}>{children}</span>;
}
export function EmptyState({title, children}:{title:string} & Content) {
  return <div className="admin-empty"><AdminIcon name="archive"/><strong>{title}</strong>{children}</div>;
}
export function Skeleton({label="Loading…"}:{label?:string}) {
  return <div className="desk-skeleton" role="status">{label}<span/><span/><span/></div>;
}
export function Toast({children,error=false}:Content & {error?:boolean}) {
  return <p className={error?"admin-error":"admin-panel-feedback"} role={error?"alert":"status"}>{children}</p>;
}
export function FormField({label,error,hint,children}:{label:string;error?:string;hint?:string;children:(props:{id:string;"aria-invalid":boolean;"aria-describedby"?:string})=>ReactNode}) {
  const id=useId();
  return <div className="desk-field"><label htmlFor={id}>{label}</label>
    {children({id,"aria-invalid":!!error,"aria-describedby":error||hint?id+"-help":undefined})}
    {(error||hint)&&<small id={id+"-help"} role={error?"alert":undefined}>{error||hint}</small>}</div>;
}

type Overlay={title:string;onClose:()=>void} & Content;
export function Modal({title,onClose,children,drawer=false}:Overlay & {drawer?:boolean}) {
  const ref=useRef<HTMLDialogElement>(null),id=useId();
  // Close while the element is still mounted so native focus returns to its opener.
  useLayoutEffect(()=>{
    const dialog=ref.current!;
    dialog.showModal();
    return ()=>dialog.close();
  },[]);
  return <dialog ref={ref} className={"desk-dialog"+(drawer?" desk-drawer":"")} aria-labelledby={id}
    onCancel={e=>{e.preventDefault();e.stopPropagation();onClose();}}>
    <header><h2 id={id}>{title}</h2><button type="button" aria-label="Close" onClick={onClose}><AdminIcon name="close"/></button></header>
    {children}
  </dialog>;
}
export function Drawer(props:Overlay){return <Modal {...props} drawer/>;}
export function ConfirmDialog({title,phrase,onClose,onConfirm,children}:{phrase:string;onConfirm:()=>void} & Overlay){
  const [value,setValue]=useState("");
  return <Modal title={title} onClose={onClose}><form className="contact-fields" onSubmit={e=>{
    e.preventDefault();if(value===phrase){onClose();onConfirm();}
  }}>{children}<label><FieldLabel>Type <strong>{phrase}</strong> to confirm</FieldLabel>
    <input required autoComplete="off" value={value} onChange={e=>setValue(e.target.value)}/></label>
    <div className="reader-row"><button type="button" onClick={onClose}>Cancel</button>
    <button className="admin-danger" disabled={value!==phrase}>Confirm</button></div>
  </form></Modal>;
}
export function Tabs({tabs,label}:{tabs:{title:string;panel:ReactNode}[];label:string}){
  const [current,select]=useState(0),id=useId();
  return <><div role="tablist" className="desk-tabs" aria-label={label}>{tabs.map(({title},i)=>
    <button key={title} type="button" role="tab" id={id+"t"+i} aria-selected={i===current} aria-controls={id+"p"+i}
      tabIndex={i===current?0:-1} onClick={()=>select(i)} onKeyDown={e=>{
        const next=({ArrowLeft:(i+tabs.length-1)%tabs.length,ArrowRight:(i+1)%tabs.length,Home:0,End:tabs.length-1} as Record<string,number>)[e.key];
        if(typeof next==="number"){e.preventDefault();select(next);document.getElementById(id+"t"+next)?.focus();}
      }}>{title}</button>)}</div>
    {tabs.map(({title,panel},i)=><div key={title} role="tabpanel" aria-labelledby={id+"t"+i} id={id+"p"+i} hidden={i!==current}>{panel}</div>)}</>;
}
export function Pagination({page,pages,onChange}:{page:number;pages:number;onChange:(page:number)=>void}){
  return <nav aria-label="Results pages" className="reader-row">
    {page>1&&<button type="button" onClick={()=>onChange(page-1)}>Previous page</button>}
    <span>Page {page} of {Math.max(1,pages,page)}</span>
    {page<pages&&<button type="button" onClick={()=>onChange(page+1)}>Next page</button>}
  </nav>;
}

export type Column<T>={label:string;sort?:string;cell:(row:T)=>ReactNode};
export type PageData<T>={items:T[];page:number;pages:number;total:number};
type GridProps<T> = {
  title:string;columns:Column<T>[];data:PageData<T>;query:string;
  onQuery:(query:string)=>void;filters?:ReactNode;submitLabel?:string;searchLabel?:string;
  bulk?:(rows:T[],clear:()=>void)=>ReactNode;empty:string;preview?:number;unit:string;
};

// Parent owns the request lifecycle. Remount on a new result set to drop stale selections.
export function DataTable<T extends {id:string}>({title,columns,data,query,onQuery,filters,submitLabel="Search",searchLabel="Search",bulk,empty,preview,unit}:GridProps<T>){
  const [hidden,hide]=useState<string[]>([]),[ids,select]=useState<string[]>([]);
  const visible=columns.filter(c=>!hidden.includes(c.label));
  const params=new URLSearchParams(query);
  const rows=data.items.slice(0,preview);
  const picked=rows.filter(r=>ids.includes(r.id));
  const order=params.get("sort")||"updatedAt",asc=params.get("direction")==="asc";
  return <>
    <form className="archive-filters" key={query} onSubmit={e=>{
      e.preventDefault();const next=new URLSearchParams();
      for(const [key,value] of new FormData(e.currentTarget))if(String(value).trim())next.set(key,String(value).trim());
      for(const k of ["sort","direction"])if(params.has(k))next.set(k,params.get(k)!);
      onQuery(next.toString());
    }}>
      <label>{searchLabel}<input name="q" type="search" maxLength={160} defaultValue={params.get("q")??""}/></label>
      {filters}<button>{submitLabel}</button>
    </form>
    <div className="desk-tools"><span>{data.total} {unit}</span>
      {bulk&&!!picked.length&&bulk(picked,()=>select([]))}
      <label className="desk-mobile-sort">Order by
        <select value={order+":"+(asc?"asc":"desc")} onChange={event=>{
          const [key,direction]=event.target.value.split(":");
          params.set("sort",key);params.set("direction",direction);params.delete("page");onQuery(params.toString());
        }}>
          <option value="updatedAt:desc">Recent first</option>
          {columns.filter(c=>c.sort&&c.sort!=="updatedAt").flatMap(c=>["asc","desc"].map(d=>
            <option key={c.sort+d} value={c.sort+":"+d}>{c.label} {d==="asc"?"ascending":"descending"}</option>))}
        </select></label>
      <details><summary>Columns</summary><div>{columns.slice(1).map(c=>
        <label key={c.label}><input type="checkbox" checked={!hidden.includes(c.label)}
          onChange={e=>hide(e.target.checked?hidden.filter(h=>h!==c.label):[...hidden,c.label])}/>{c.label}</label>)}</div></details>
    </div>
    {!rows.length?<EmptyState title={empty}><button type="button" onClick={()=>onQuery("")}>Clear filters</button></EmptyState>:
      <div className="table-scroll" tabIndex={0} role="region" aria-label={title}><table><caption className="sr-only">{title}</caption>
        <thead><tr>{bulk&&<th><input type="checkbox" aria-label="Select this page" checked={picked.length===rows.length} onChange={e=>select(e.target.checked?rows.map(r=>r.id):[])}/></th>}
          {visible.map(c=><th key={c.label} scope="col" aria-sort={c.sort===order?(asc?"ascending":"descending"):undefined}>
            {c.sort?<button className="desk-sort" type="button" onClick={()=>{
              params.set("sort",c.sort!);params.set("direction",c.sort===order&&asc?"desc":"asc");params.delete("page");onQuery(params.toString());
            }}>{c.label} {c.sort===order?(asc?"↑":"↓"):"↕"}</button>:c.label}
          </th>)}</tr></thead>
        <tbody>{rows.map((r,i)=><tr key={r.id}>{bulk&&<td data-label="Select"><input aria-label={"Select row "+(i+1)} type="checkbox" checked={ids.includes(r.id)} onChange={e=>select(e.target.checked?[...ids,r.id]:ids.filter(id=>id!==r.id))}/></td>}
          {visible.map(c=><td key={c.label} data-label={c.label}>{c.cell(r)}</td>)}</tr>)}</tbody>
      </table></div>}
    {!preview&&<Pagination page={data.page} pages={data.pages} onChange={p=>{params.set("page",String(p));onQuery(params.toString());}}/>}
  </>;
}
