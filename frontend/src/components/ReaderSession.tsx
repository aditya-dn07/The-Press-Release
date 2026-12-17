"use client";
import Link from "next/link";
import {createContext,useContext,useEffect,useState,useCallback,type ReactNode} from "react";
import {request} from "@/lib/reader-client";
import ClientAccess from "./ClientAccess";
type Me={name:string;email:string;session?:{restricted:boolean;assuranceLevel:string;passwordOnlyAdmin?:boolean}};
const Session=createContext<{me:Me|null;ready:boolean;refresh:()=>Promise<Me|null>}>({me:null,ready:false,refresh:async()=>null});
export function ReaderSession({children}:{children:ReactNode}){
  const [me,setMe]=useState<Me|null>(null),[ready,setReady]=useState(false);
  const refresh=useCallback(async()=>{try{const current=await request<Me>("me");setMe(current);return current;}catch{setMe(null);return null;}finally{setReady(true);}},[]);
  useEffect(()=>{void Promise.resolve().then(refresh);const focus=()=>void refresh();window.addEventListener("focus",focus);return()=>window.removeEventListener("focus",focus);},[refresh]);
  return <Session.Provider value={{me,ready,refresh}}>{children}</Session.Provider>;
}
export const useReader=()=>useContext(Session);
export function AccountMenu(){
  const {me,refresh}=useReader();
  return me?<nav aria-label="Account"><Link href={me.session?.restricted?'/staff/mfa':'/reader'}>{me.name}</Link>{(me.session?.assuranceLevel==='mfa'||me.session?.passwordOnlyAdmin)&&<Link href="/admin">Staff workspace</Link>}{!me.session?.restricted&&<ClientAccess/>}<button onClick={async()=>{try{await request("auth/logout","POST",{});await refresh();window.location.assign("/");}catch{window.location.assign("/login");}}}>Log out</button></nav>:
    <nav aria-label="Account"><Link href="/login">Login</Link><Link href="/register">Register</Link></nav>;
}
