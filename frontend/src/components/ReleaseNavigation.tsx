"use client";
import { useEffect, useRef, useState, useSyncExternalStore, type ComponentProps } from "react";
import Link, { useLinkStatus } from "next/link";
const subscribe = () => () => {};
export function ReleaseDate({value,includeTime=false}:{value:string;includeTime?:boolean}) {
  const zone = useSyncExternalStore(subscribe,()=>Intl.DateTimeFormat().resolvedOptions().timeZone || "Pacific/Auckland",()=>"Pacific/Auckland");
  return <time dateTime={value}>{new Intl.DateTimeFormat("en-NZ",{dateStyle:"medium",...(includeTime?{timeStyle:"short" as const}:{}),timeZone:zone}).format(new Date(value))}{includeTime?" ("+zone+")":""}</time>;
}
export function Pending() {
  const {pending}=useLinkStatus();
  return pending?<span className="navigation-pending" role="status"><span className="sr-only">Loading…</span></span>:null;
}

export function NavigationLink({children, ...props}:ComponentProps<typeof Link>) {
  return <Link prefetch={false} {...props}>{children}<Pending/></Link>;
}

export function AccountEntryLink({children, ...props}:Pick<ComponentProps<typeof Link>, "href" | "className" | "aria-current" | "children">) {
  const [intent,setIntent]=useState(false);
  const timer=useRef<ReturnType<typeof setTimeout>>(null);
  useEffect(()=>()=>clearTimeout(timer.current??undefined),[]);
  function cancelPrefetch() {
    clearTimeout(timer.current??undefined);
    timer.current=null;
  }
  function schedulePrefetch() {
    if(intent||timer.current!==null)return;
    timer.current=setTimeout(()=>{
      timer.current=null;
      setIntent(true);
    },150);
  }
  return <NavigationLink {...props} prefetch={intent}
    onMouseEnter={schedulePrefetch} onFocus={schedulePrefetch}
    onMouseLeave={cancelPrefetch} onBlur={cancelPrefetch} onNavigate={cancelPrefetch}>
    {children}
  </NavigationLink>;
}
