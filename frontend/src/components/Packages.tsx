"use client";
import {useState} from 'react';
import Link from 'next/link';
import type {Package} from '@/lib/content';
import {useAssurance} from './Assurance';
import {Toast,ConfirmDialog} from './AdminUI';
import FieldLabel from "@/components/FieldLabel";

type Organisation={id:string;name:string;entitlementRows:{package:{code:string};overrides:Record<string,number>|null}[]};
const caps=[['members','Team members',1000],['storageMb','Storage (MB)',102400],['submissions','Submissions per rolling 24 hours',1000]] as const;
function amounts(data:FormData){
  return Object.fromEntries(caps.filter(([key])=>data.get(key)).map(([key])=>[key,Number(data.get(key))]));
}
function Limits({plan,overrides}:{plan?:Package;overrides?:Record<string,number>}){
  return <div className="desk-grid">{caps.map(([key,label,max])=><label key={key}><FieldLabel required={!overrides}>{label}</FieldLabel>
    <input type="number" min={1} max={max} required={!overrides} name={key} defaultValue={overrides?.[key]??plan?.[key]}/></label>)}</div>;
}
export default function Packages({initial}:{initial:Package[]}){
  const {assured,modal}=useAssurance();
  const [plans,setPlans]=useState(initial),[removing,setRemoving]=useState<Package|null>(null);
  const [busy,setBusy]=useState(false),[message,setMessage]=useState(''),[error,setError]=useState('');
  async function apply(body:unknown){
    setBusy(true);setError('');setMessage('');
    try{setPlans(await assured('admin/packages','PATCH',body));setMessage('Package catalogue updated.');return true;}
    catch(e){setError((e as Error).message);return false;}finally{setBusy(false);}
  }
  function form(p?:Package){
    return <form className="contact-fields" onSubmit={async e=>{
      e.preventDefault();const form=e.currentTarget,d=new FormData(form);
      if(await apply({action:'save',id:p?.id,code:d.get('code'),active:d.has('active'),plan:{name:d.get('name'),priceCents:d.get('price')?Math.round(Number(d.get('price'))*100):null,...amounts(d)}})&&!p)form.reset();
    }}>
      <div className="desk-grid">
      <label><FieldLabel>Package name</FieldLabel><input required name="name" minLength={2} maxLength={100} defaultValue={p?.name}/></label>
      <label><FieldLabel required={!p}>Permanent code</FieldLabel><input required name="code" pattern="[a-z][a-z0-9\-]{1,50}" readOnly={!!p} defaultValue={p?.code}/></label>
      <label>Price (NZD, optional)<input type="number" name="price" min={0} step=".01" max={1000000} defaultValue={p?.priceCents==null?'':p.priceCents/100}/></label></div>
      <Limits plan={p}/>
      <label className="check-field"><input type="checkbox" name="active" defaultChecked={p?.active}/>Active</label>
      <div className="reader-row"><button disabled={busy}>{p?'Save changes':'Create package'}</button>{p&&p.code!=='launch-placeholder'&&!p.assigned&&<button type="button" className="admin-danger" disabled={busy} onClick={()=>setRemoving(p)}>Delete unused package</button>}</div>
    </form>;
  }
  return <section className="admin-panel admin-section-panel">{modal}
    <div className="admin-form-card" id="create-plan"><h2>Create a package</h2><p>Pricing is private until enabled by the operator. Assign packages from an <Link href="/admin/organisations">organisation detail page</Link>.</p>{form()}</div>
    <Toast error={!!error}>{error||(busy?'Saving…':message)}</Toast>
    <h2>Package catalogue</h2><p>Inactive packages retain existing assignments. The launch package remains the default for new organisations.</p>
    {!plans.length&&<p>No packages yet.</p>}{plans.map(p=><details className="admin-disclosure" key={p.id}>
      <summary>{p.name} · {p.active?'Active':'Inactive'} · {p.assigned} historical assignments</summary>{form(p)}
    </details>)}
    {removing&&<ConfirmDialog title="Delete unused package" phrase={removing.code} onClose={()=>setRemoving(null)} onConfirm={()=>void apply({action:'delete',id:removing.id})}><p>{removing.name} will be permanently removed.</p></ConfirmDialog>}
  </section>;
}
export function Assignment({org}:{org:Organisation}){
  const {assured,modal}=useAssurance();
  const [plans,setPlans]=useState<Package[]|null>(null),[current,setCurrent]=useState(org.entitlementRows[0]);
  const [busy,setBusy]=useState(false),[error,setError]=useState(''),[message,setMessage]=useState('');
  async function load(){
    setBusy(true);setError('');
    try{setPlans((await assured<Package[]>('admin/packages')).filter(p=>p.active));}
    catch(e){setError((e as Error).message);}finally{setBusy(false);}
  }
  return <details className="admin-disclosure" onToggle={e=>{if(e.currentTarget.open&&!plans)void load();}}>
    <summary>Package · {current?.package.code??'Default'}</summary>{modal}
    {plans?.length?<form className="contact-fields" key={current?.package.code} onSubmit={async e=>{
      e.preventDefault();const d=new FormData(e.currentTarget),id=d.get('id'),overrides=amounts(d);
      setBusy(true);setError('');setMessage('');
      try{
        await assured('admin/packages','PATCH',{action:'assign',id,organisationId:org.id,overrides});
        setCurrent({package:{code:plans.find(p=>p.id===id)!.code},overrides});setMessage('Assignment updated.');
      }catch(err){setError((err as Error).message);}finally{setBusy(false);}
    }}><label><FieldLabel>Package</FieldLabel><select required name="id" defaultValue={plans.find(p=>p.code===current?.package.code)?.id??''}><option value="">Select a package</option>{plans.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
      <p>Override individual limits for {org.name}. Leave fields blank to inherit the package defaults.</p>
      <Limits overrides={current?.overrides??{}}/><button disabled={busy}>Assign package</button>
    </form>:plans?<p>No active packages.</p>:null}
    {(error||message||busy)&&<Toast error={!!error}>{error||(busy?'Please wait…':message)}</Toast>}
    {!plans&&error&&<button onClick={()=>void load()}>Retry</button>}
  </details>;
}
