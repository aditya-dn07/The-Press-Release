"use client";
import Link from "next/link";
import {useCallback,useEffect,useState} from "react";
import {request} from "@/lib/reader-client";
import {useHydrated} from '@/lib/use-hydrated';
import FieldLabel from "@/components/FieldLabel";
export type Item={reference?:string;slug?:string;title?:string;name?:string;type?:string;company?:string;unavailable?:boolean;savedAt?:string};
export type Profile={name:string;email:string;region:string|null};
export type Pref={topics:string[];alertFrequency:string;newsletterOptIn:boolean};
export type Options={regions:{slug:string;name:string}[];topics:{slug:string;name:string}[];consentWording:string};
export type ReaderSession={id:string;createdAt:string;expiresAt:string};
type Initial={csrf?:string;options?:Options;profile?:Profile;pref?:Pref;sessions?:ReaderSession[];items?:Item[];next?:string;counts?:{saved:number;followed:number}};
function formFeedback(result?:string){
  switch(result){
    case 'saved': return 'Changes saved.';
    case 'invalid': return 'Check the required fields and try again.';
    case 'credentials': return 'Check your password or sign in again.';
    case 'forbidden': return 'This action is unavailable. Reload the page and try again.';
    case 'limited': return 'Too many attempts. Please wait and try again.';
    case 'unavailable': return 'The request could not be completed. Please try again.';
    default: return '';
  }
}
export default function ReaderPanel({mode,initial,result}:{mode:string;initial?:Initial;result?:string}){
  const ready=useHydrated();
  const [items,setItems]=useState<Item[]>(initial?.items??[]),[next,setNext]=useState<string|null>(initial?.next??null),[message,setMessage]=useState(()=>formFeedback(result)),[loading,setLoading]=useState(!initial);
  const [profile,setProfile]=useState<Profile>(initial?.profile??{name:"",email:"",region:null}),[pref,setPref]=useState<Pref>(initial?.pref??{topics:[],alertFrequency:"off",newsletterOptIn:false});
  const [options,setOptions]=useState<Options>(initial?.options??{regions:[],topics:[],consentWording:""}),[sessions,setSessions]=useState<ReaderSession[]>(initial?.sessions??[]);
  const [counts,setCounts]=useState(initial?.counts??{saved:0,followed:0}),[busy,setBusy]=useState(false);
  const load=useCallback(async(page?:string)=>{
    setLoading(true);setMessage("");
    try{
      if(mode==="profile"){const [p,o,s]=await Promise.all([request<Profile>("reader/profile"),request<Options>("reader/options"),request<typeof sessions>("auth/sessions")]);setProfile(p);setOptions(o);setSessions(s);}
      else if(mode==="preferences"){const [p,o]=await Promise.all([request<Pref>("reader/preferences"),request<Options>("reader/options")]);setPref(p);setOptions(o);}
      else{
        const endpoint=mode==="dashboard"?"feed":mode==="following"?"follows":"saved";
        const r=await request<{items:Item[];next?:string}>("reader/"+endpoint+(page?"?page="+encodeURIComponent(page):""));setItems(r.items);setNext(r.next??null);
        if(mode==="dashboard")setCounts(await request("reader/counts"));
      }
    }catch(e){setMessage((e as Error).message);}finally{setLoading(false);}
  },[mode]);
  useEffect(()=>{if(!initial)void Promise.resolve().then(()=>load());},[initial,load]);
  async function action(fn:()=>Promise<unknown>){setBusy(true);try{await fn();setMessage("Changes saved.");}catch(e){setMessage((e as Error).message);}finally{setBusy(false);}}
  if(loading)return <section><h2>{mode[0].toUpperCase()+mode.slice(1)}</h2><p role="status">Loading…</p></section>;
  const csrf=<input type="hidden" name="_csrf" value={initial?.csrf??''}/>;
  return <section><h2>{mode[0].toUpperCase()+mode.slice(1)}</h2>
    {loading&&<p role="status">Loading…</p>}<p role="status" aria-live="polite">{message}</p>
    {message&&(ready?<button onClick={()=>void load()}>Reload</button>:<Link href={'/reader/'+mode}>Reload</Link>)}
    {mode==="dashboard"&&<p>{counts.saved} saved · {counts.followed} followed</p>}
    {mode==="profile"?<>
      <form className="contact-fields" method="post" action="/api/reader/profile" onSubmit={e=>{if(!ready)return;e.preventDefault();void action(()=>request("reader/profile","PATCH",{name:profile.name,region:profile.region}));}}>
        {csrf}<label><FieldLabel>Display name</FieldLabel><input name="name" required pattern=".*\S.*" autoComplete="name" maxLength={120} value={profile.name} onChange={e=>setProfile({...profile,name:e.target.value})}/></label>
        <p>Verified email · {profile.email}</p><label>NZ region<select name="region" value={profile.region??""} onChange={e=>setProfile({...profile,region:e.target.value||null})}>
          <option value="">No region selected</option>{options.regions.map(r=><option key={r.slug} value={r.slug}>{r.name}</option>)}</select></label><button disabled={busy}>Save profile</button>
      </form><h3>Sessions</h3><ul>{sessions.map(s=><li key={s.id}>Signed in {new Date(s.createdAt).toISOString().slice(0,16).replace('T',' ')} UTC <form method="post" action={'/api/auth/sessions/'+s.id} onSubmit={e=>{if(!ready)return;e.preventDefault();void action(async()=>{await request("auth/sessions/"+s.id,"DELETE",{});await load();});}}>{csrf}<button disabled={busy}>Revoke session</button></form></li>)}</ul>
      <form method="post" action="/api/reader/sessions/revoke-others" onSubmit={e=>{if(!ready)return;e.preventDefault();void action(async()=>{await request("reader/sessions/revoke-others","POST",{});await load();});}}>{csrf}<button disabled={busy}>Revoke all other sessions</button></form>
      <noscript><form method="post" action="/api/auth/logout">{csrf}<button>Log out</button></form></noscript>
      <h3>Export or delete your account</h3><form method="post" action="/api/reader/export" className="contact-fields" onSubmit={e=>{if(!ready)return;e.preventDefault();const f=new FormData(e.currentTarget);void action(async()=>{
        const res=await request("reader/export","POST",{password:f.get("password")});const url=URL.createObjectURL(new Blob([JSON.stringify(res,null,2)],{type:"application/json"}));
        const a=document.createElement("a");a.href=url;a.download="reader-data.json";a.click();URL.revokeObjectURL(url);
      });}}>{csrf}<label><FieldLabel>Confirm password</FieldLabel><input type="password" name="password" required autoComplete="current-password" maxLength={256}/></label><button disabled={busy}>Download my JSON</button></form>
      <form method="post" action="/api/reader/delete" className="contact-fields" onSubmit={e=>{if(!ready)return;e.preventDefault();const f=new FormData(e.currentTarget);void action(async()=>{await request("reader/delete","POST",{password:f.get("password"),confirmation:f.get("confirmation")});location.assign("/");});}}>
        {csrf}<label><FieldLabel>Password for deletion</FieldLabel><input name="password" type="password" required maxLength={256} autoComplete="current-password"/></label>
        <label><FieldLabel>Type DELETE MY ACCOUNT</FieldLabel><input name="confirmation" required pattern="DELETE MY ACCOUNT" maxLength={17} autoComplete="off"/></label><button disabled={busy}>Delete my account</button>
      </form></>:mode==="preferences"?<form className="contact-fields" method="post" action="/api/reader/preferences" onSubmit={e=>{if(!ready)return;e.preventDefault();void action(()=>request("reader/preferences","PATCH",pref));}}>
        {csrf}<fieldset><legend>Topics</legend>{options.topics.map(t=><label key={t.slug}><span><input name="topics" value={t.slug} type="checkbox" checked={pref.topics.includes(t.slug)} onChange={e=>setPref({...pref,topics:e.target.checked?[...pref.topics,t.slug]:pref.topics.filter(s=>s!==t.slug)})}/>{t.name}</span></label>)}</fieldset>
        <label>Alert frequency<select name="alertFrequency" value={pref.alertFrequency} onChange={e=>setPref({...pref,alertFrequency:e.target.value})}>{["off","daily","weekly"].map(v=><option key={v}>{v}</option>)}</select></label>
        <label><span><input name="newsletterOptIn" type="checkbox" checked={pref.newsletterOptIn} onChange={e=>setPref({...pref,newsletterOptIn:e.target.checked})}/>{options.consentWording || "Newsletter opt-in"}</span></label>
        <button disabled={busy}>Save preferences</button></form>:<>
        {!loading&&!items.length&&<p>{mode==="dashboard"?"Follow an organisation, industry or location to see releases here.":"Your list is empty."}</p>}
        <ul>{items.map((r,i)=><li key={r.reference??r.slug??i} className="reader-row">{r.unavailable?<p>This article is no longer available</p>:
          <Link href={mode==="following"?(r.type==="company"?"/newsroom/":r.type==="industry"?"/industries/":"/locations/")+r.slug:"/press-releases/"+r.slug}>{r.title??r.name}</Link>}
          {mode!=="dashboard"&&<button disabled={busy} onClick={()=>void action(async()=>{await request(mode==="following"?"reader/follow-reference/"+r.type+"/"+r.reference:"reader/saved-reference/"+r.reference,"DELETE",{});await load();})}>Remove</button>}
        </li>)}</ul>{next&&<button onClick={()=>void load(next)}>Next page</button>}
      </>}
  </section>;
}
