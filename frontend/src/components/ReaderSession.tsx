"use client";
import Link from "next/link";
import {usePathname} from "next/navigation";
import {createContext,useContext,useEffect,useState,useCallback,useRef,type ReactNode} from "react";
import {ApiError,request} from "@/lib/reader-client";
import ClientAccess from "./ClientAccess";
type Me={name:string;email:string;session?:{restricted:boolean;assuranceLevel:string;passwordOnlyAdmin?:boolean}};
const Session=createContext<{me:Me|null;ready:boolean;refresh:()=>Promise<Me|null>}>({me:null,ready:false,refresh:async()=>null});
export function ReaderSession({children}:{children:ReactNode}){
  const [me,setMe]=useState<Me|null>(null),[ready,setReady]=useState(false);
  const nextCheck=useRef(0);
  const refresh=useCallback(async()=>{
    nextCheck.current=Date.now()+5000;
    try{const current=await request<Me>("me");setMe(current);return current;}
    catch(error){
      if(error instanceof ApiError){
        if(error.status===401||error.status===403)setMe(null);
        if(error.status===429)nextCheck.current=Date.now()+(error.retryAfter??15000);
      }
      return null;
    }finally{setReady(true);}
  },[]);
  useEffect(()=>{
    void Promise.resolve().then(refresh);
    const focus=()=>{if(!document.hidden&&Date.now()>=nextCheck.current)void refresh();};
    window.addEventListener("focus",focus);
    return()=>window.removeEventListener("focus",focus);
  },[refresh]);
  return <Session.Provider value={{me,ready,refresh}}>{children}</Session.Provider>;
}
export const useReader=()=>useContext(Session);
export function AccountMenu(){
  const {me,refresh}=useReader();
  const path=usePathname();
  const [failed,setFailed]=useState(false);
  async function logout(){
    try {
      await request("auth/logout","POST",{});
      await refresh();
      window.location.assign(path==="/publisher"||path.startsWith("/publisher/")?"/publisher/login":"/");
    } catch {setFailed(true);}
  }
  return <nav aria-label="Account">
    {me?<><Link prefetch={false} href={me.session?.restricted?'/staff/mfa':'/reader'}>{me.name}</Link>
      {(me.session?.assuranceLevel==='mfa'||me.session?.passwordOnlyAdmin)&&<Link prefetch={false} href="/admin">Staff workspace</Link>}
      {!me.session?.restricted&&<ClientAccess/>}
      <button onClick={logout}>Log out</button>
      {failed&&<span role="alert">Logout failed. Try again.</span>}
    </>:<>
      <Link href="/login">Reader login</Link>
      <Link href="/publisher/login">Publisher login</Link>
      <Link href="/register">Register</Link>
    </>}
  </nav>;
}
