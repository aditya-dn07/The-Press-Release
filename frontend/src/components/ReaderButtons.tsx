"use client";
import {createContext,useContext,useEffect,useRef,useState,type ReactNode} from "react";
import {useReader} from "./ReaderSession";
import {request} from "@/lib/reader-client";

const Saves=createContext<{saved:string[];busy:boolean;ready:boolean;toggle:(slug:string)=>Promise<void>}>({saved:[],busy:false,ready:false,toggle:async()=>{}});
export function SaveGroup({slugs,children}:{slugs:string[];children:ReactNode}){
  const {me,ready}=useReader(),[saved,setSaved]=useState<string[]>([]),[message,setMessage]=useState(""),[busy,setBusy]=useState(false);
  const key=slugs.join(","),revision=useRef(0),ownerKey=me?.email??"guest";
  const [loadedFor,setLoadedFor]=useState<string|null>(null);
  useEffect(()=>{let active=true;const version=revision.current;
    void Promise.resolve().then(async()=>{if(me){try{
      const result=await request<{saved:string[]}>("reader/saved/lookup","POST",{releases:key.split(",")});
      if(active&&version===revision.current)setSaved(result.saved);
    }catch{if(active)setMessage("Saved status unavailable. Retry a save to check.");}}else if(active)setSaved([]);
    if(active)setLoadedFor(ownerKey);});
    return()=>{active=false;};
  },[me,key,ownerKey]);
  async function toggle(slug:string){
    if(!me){window.location.assign("/login?returnTo="+encodeURIComponent("/press-releases/"+slug)+"&save="+encodeURIComponent(slug));return;}
    revision.current++;setBusy(true);setMessage("");
    try{const on=saved.includes(slug);await request("reader/saved/"+slug,on?"DELETE":"PUT",{});setSaved(on?saved.filter(s=>s!==slug):[...saved,slug]);setMessage(on?"Removed from saved.":"Release saved.");}
    catch{setMessage("Save failed. Please retry.");}finally{setBusy(false);}
  }
  return <Saves.Provider value={{saved,busy,ready:ready&&loadedFor===ownerKey,toggle}}>{children}<p role="status" aria-live="polite">{message}</p></Saves.Provider>;
}
export function SaveButton({slug}:{slug:string}){
  const {saved,busy,ready,toggle}=useContext(Saves);
  if(!ready)return <span role="status">Checking saved status…</span>;
  return <button data-save={slug} aria-label={"Save "+slug} aria-pressed={saved.includes(slug)} disabled={busy} onClick={()=>void toggle(slug)}>{saved.includes(slug)?"Saved":"Save"}</button>;
}
export function SaveButtons({slugs}:{slugs:string[]}){
  return <SaveGroup slugs={slugs}>{slugs.map(slug=><SaveButton key={slug} slug={slug}/>)}</SaveGroup>;
}
export function FollowButton({type,slug}:{type:string;slug:string}){
  const {me,ready}=useReader(),[following,setFollowing]=useState(false),[message,setMessage]=useState(""),[busy,setBusy]=useState(false);
  const [loadedFor,setLoadedFor]=useState<{owner:typeof me;type:string;slug:string}|null>(null);
  useEffect(()=>{let active=true;if(!ready)return;void Promise.resolve().then(async()=>{if(!active)return;
    try{const result=me?await request<{items:{type:string;slug?:string}[]}>("reader/follows"):null;
      if(active)setFollowing(result?.items.some(t=>t.type===type&&t.slug===slug)??false);
    }catch{if(active)setMessage("Follow status unavailable.");}finally{if(active)setLoadedFor({owner:me,type,slug});}
  });return()=>{active=false;};},[ready,me,type,slug]);
  return <div><button aria-pressed={following} disabled={busy||!ready||loadedFor?.owner!==me||loadedFor?.type!==type||loadedFor?.slug!==slug} onClick={async()=>{
    if(!me){window.location.assign("/login?returnTo="+encodeURIComponent(window.location.pathname));return;}setBusy(true);
    try{await request("reader/follows/"+type+"/"+slug,following?"DELETE":"PUT",{});setFollowing(!following);setMessage(following?"Unfollowed.":"Following.");}
    catch{setMessage("Follow failed. Please retry.");}finally{setBusy(false);}
  }}>{following?"Following":"Follow"}</button><p role="status" aria-live="polite">{message}</p></div>;
}
