"use client";
import Link from "next/link";
import {useCallback,useEffect,useState} from "react";
import {request} from "@/lib/reader-client";
type Item={reference?:string;slug?:string;title?:string;name?:string;type?:string;company?:string;unavailable?:boolean;savedAt?:string};
type Profile={name:string;email:string;region:string|null};
type Pref={topics:string[];alertFrequency:string;newsletterOptIn:boolean};
type Options={regions:{slug:string;name:string}[];topics:{slug:string;name:string}[];consentWording:string};
export default function ReaderPanel({mode}:{mode:string}){
  const [items,setItems]=useState<Item[]>([]),[next,setNext]=useState<string|null>(null),[message,setMessage]=useState(""),[loading,setLoading]=useState(true);
  const [profile,setProfile]=useState<Profile>({name:"",email:"",region:null}),[pref,setPref]=useState<Pref>({topics:[],alertFrequency:"off",newsletterOptIn:false});
  const [options,setOptions]=useState<Options>({regions:[],topics:[],consentWording:""}),[sessions,setSessions]=useState<{id:string;createdAt:string;expiresAt:string}[]>([]);
  const [counts,setCounts]=useState({saved:0,followed:0}),[busy,setBusy]=useState(false);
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
  useEffect(()=>{void Promise.resolve().then(()=>load());},[load]);
  async function action(fn:()=>Promise<unknown>){setBusy(true);try{await fn();setMessage("Changes saved.");}catch(e){setMessage((e as Error).message);}finally{setBusy(false);}}
  if(loading)return <section><h2>{mode[0].toUpperCase()+mode.slice(1)}</h2><p role="status">Loading…</p></section>;
  return <section><h2>{mode[0].toUpperCase()+mode.slice(1)}</h2>
    {loading&&<p role="status">Loading…</p>}<p role="status" aria-live="polite">{message}</p>
    {message&&<button onClick={()=>void load()}>Reload</button>}
    {mode==="dashboard"&&<p>{counts.saved} saved · {counts.followed} followed</p>}
    {mode==="profile"?<>
      <form className="contact-fields" onSubmit={e=>{e.preventDefault();void action(()=>request("reader/profile","PATCH",{name:profile.name,region:profile.region}));}}>
        <label>Display name<input required maxLength={120} value={profile.name} onChange={e=>setProfile({...profile,name:e.target.value})}/></label>
        <p>Verified email · {profile.email}</p><label>NZ region<select value={profile.region??""} onChange={e=>setProfile({...profile,region:e.target.value||null})}>
          <option value="">No region selected</option>{options.regions.map(r=><option key={r.slug} value={r.slug}>{r.name}</option>)}</select></label><button disabled={busy}>Save profile</button>
      </form><h3>Sessions</h3><ul>{sessions.map(s=><li key={s.id}>Signed in {new Date(s.createdAt).toLocaleString()} <button onClick={()=>void action(async()=>{await request("auth/sessions/"+s.id,"DELETE",{});await load();})}>Revoke session</button></li>)}</ul>
      <button onClick={()=>void action(async()=>{await request("reader/sessions/revoke-others","POST",{});await load();})}>Revoke all other sessions</button>
      <h3>Export or delete your account</h3><form className="contact-fields" onSubmit={e=>{e.preventDefault();const f=new FormData(e.currentTarget);void action(async()=>{
        const res=await request("reader/export","POST",{password:f.get("password")});const url=URL.createObjectURL(new Blob([JSON.stringify(res,null,2)],{type:"application/json"}));
        const a=document.createElement("a");a.href=url;a.download="reader-data.json";a.click();URL.revokeObjectURL(url);
      });}}><label>Confirm password<input type="password" name="password" required autoComplete="current-password" maxLength={256}/></label><button disabled={busy}>Download my JSON</button></form>
      <form className="contact-fields" onSubmit={e=>{e.preventDefault();const f=new FormData(e.currentTarget);void action(async()=>{await request("reader/delete","POST",{password:f.get("password"),confirmation:f.get("confirmation")});location.assign("/");});}}>
        <label>Password for deletion<input name="password" type="password" required autoComplete="current-password"/></label>
        <label>Type DELETE MY ACCOUNT<input name="confirmation" required/></label><button disabled={busy}>Delete my account</button>
      </form></>:mode==="preferences"?<form className="contact-fields" onSubmit={e=>{e.preventDefault();void action(()=>request("reader/preferences","PATCH",pref));}}>
        <fieldset><legend>Topics</legend>{options.topics.map(t=><label key={t.slug}><span><input type="checkbox" checked={pref.topics.includes(t.slug)} onChange={e=>setPref({...pref,topics:e.target.checked?[...pref.topics,t.slug]:pref.topics.filter(s=>s!==t.slug)})}/>{t.name}</span></label>)}</fieldset>
        <label>Alert frequency<select value={pref.alertFrequency} onChange={e=>setPref({...pref,alertFrequency:e.target.value})}>{["off","daily","weekly"].map(v=><option key={v}>{v}</option>)}</select></label>
        <label><span><input type="checkbox" checked={pref.newsletterOptIn} onChange={e=>setPref({...pref,newsletterOptIn:e.target.checked})}/>{options.consentWording || "Newsletter opt-in"}</span></label>
        <button disabled={busy}>Save preferences</button></form>:<>
        {!loading&&!items.length&&<p>{mode==="dashboard"?"Follow an organisation, industry or location to see releases here.":"Your list is empty."}</p>}
        <ul>{items.map((r,i)=><li key={r.reference??r.slug??i} className="reader-row">{r.unavailable?<p>This article is no longer available</p>:
          <Link href={mode==="following"?(r.type==="company"?"/newsroom/":r.type==="industry"?"/industries/":"/locations/")+r.slug:"/press-releases/"+r.slug}>{r.title??r.name}</Link>}
          {mode!=="dashboard"&&<button disabled={busy} onClick={()=>void action(async()=>{await request(mode==="following"?"reader/follow-reference/"+r.type+"/"+r.reference:"reader/saved-reference/"+r.reference,"DELETE",{});await load();})}>Remove</button>}
        </li>)}</ul>{next&&<button onClick={()=>void load(next)}>Next page</button>}
      </>}
  </section>;
}
