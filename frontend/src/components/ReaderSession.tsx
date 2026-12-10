"use client";
import Link from "next/link";
import {createContext,useContext,useEffect,useState,useCallback,type ReactNode} from "react";
import {request} from "@/lib/reader-client";
import ClientAccess from "./ClientAccess";
type Me={name:string;email:string};
const Session=createContext<{me:Me|null;ready:boolean;refresh:()=>Promise<void>}>({me:null,ready:false,refresh:async()=>{}});
export function ReaderSession({children}:{children:ReactNode}){
  const [me,setMe]=useState<Me|null>(null),[ready,setReady]=useState(false);
  const refresh=useCallback(async()=>{try{setMe(await request<Me>("me"));}catch{setMe(null);}finally{setReady(true);}},[]);
  useEffect(()=>{void Promise.resolve().then(refresh);const focus=()=>void refresh();window.addEventListener("focus",focus);return()=>window.removeEventListener("focus",focus);},[refresh]);
  return <Session.Provider value={{me,ready,refresh}}>{children}</Session.Provider>;
}
export const useReader=()=>useContext(Session);
export function AccountMenu(){
  const {me,refresh}=useReader();
  return me?<nav aria-label="Account"><Link href="/reader">{me.name}</Link><ClientAccess/><button onClick={async()=>{try{await request("auth/logout","POST",{});await refresh();window.location.assign("/");}catch{window.location.assign("/login");}}}>Log out</button></nav>:
    <nav aria-label="Account"><Link href="/login">Login</Link><Link href="/register">Register</Link></nav>;
}
