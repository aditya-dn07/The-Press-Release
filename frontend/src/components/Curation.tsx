"use client";
import Link from 'next/link';
import {useRouter} from 'next/navigation';
import {useState} from 'react';
import {request} from '@/lib/reader-client';
import {Tabs,Toast} from './AdminUI';
import FieldLabel from "@/components/FieldLabel";

const names:Record<string,string>={featured:'Featured releases',sectors:'Directories','why-us':'Why us',recent:'Recent announcements','process-redesign':'How it works'};
type Item={id:string;title:string;slug:string;featureRank:number;featureStart:string|null;featureEnd:string|null};
export default function Curation({initial}:{initial:{items:Item[];sections:string[]|null}}){
  const [sections,set]=useState(initial.sections??Object.keys(names)),[saving,busy]=useState(false);
  const [message,show]=useState(''),[error,fail]=useState(false),router=useRouter();
  async function save(path:string,data:unknown){
    busy(true);fail(false);show('Saving…');
    try{await request('admin/'+path,'PATCH',data);show('Homepage selection saved.');router.refresh();}
    catch(e){fail(true);show((e as Error).message);}finally{busy(false);}
  }
  return <section className="admin-panel">
    <h2>Homepage settings</h2><Toast error={error}>{message}</Toast>
    <Tabs label="Curation" tabs={[
      {title:'Featured',panel:<>
        <p>Use the <Link href="/admin/review?status=Published">published release queue</Link> to add stories. Lower positions appear first. Times use UTC.</p>
        {!initial.items.length&&<p>No featured releases selected.</p>}
        {initial.items.map(item=><form key={item.id} className="desk-record contact-fields" onSubmit={e=>{
          e.preventDefault();const f=new FormData(e.currentTarget);
          const time=(k:string)=>f.get(k)?new Date(f.get(k)+'Z').toISOString():null;
          void save('releases/'+item.id+'/feature',{featured:f.has('featured'),reason:'Homepage selection updated',featureRank:Number(f.get('position')),featureStart:time('start'),featureEnd:time('end')});
        }}>
          <h3><Link href={'/admin/releases/'+item.slug}>{item.title}</Link></h3>
          <div className="desk-fields">
            <label><FieldLabel>Position</FieldLabel><input required type="number" name="position" min={0} max={99999} defaultValue={item.featureRank}/></label>
            <label>Start (UTC)<input type="datetime-local" name="start" defaultValue={item.featureStart?.slice(0,16)}/></label>
            <label>End (UTC)<input type="datetime-local" name="end" defaultValue={item.featureEnd?.slice(0,16)}/></label>
          </div><label><input type="checkbox" name="featured" defaultChecked/> Featured</label>
          <button disabled={saving}>Save selection</button>
        </form>)}
      </>},
      {title:'Sections',panel:<>
        {[...sections,...Object.keys(names).filter(k=>!sections.includes(k))].map((key,i)=><div key={key} className="reader-row desk-record">
          <label><input type="checkbox" checked={sections.includes(key)} onChange={e=>set(e.target.checked?[...sections,key]:sections.filter(k=>k!==key))}/>{names[key]}</label>
          {sections.includes(key)&&[-1,1].map(n=><button key={n} type="button" disabled={!sections[i+n]} onClick={()=>{
            const next=[...sections];next.splice(i,1);next.splice(i+n,0,key);set(next);
          }}>Move {n===1?'down':'up'}</button>)}
        </div>)}
        <button disabled={saving} onClick={()=>void save('curation',{sections})}>Save sections</button>
      </>},
    ]}/>
  </section>;
}
