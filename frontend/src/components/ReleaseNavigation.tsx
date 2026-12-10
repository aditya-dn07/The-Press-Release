"use client";
import { useSyncExternalStore } from "react";
import { useLinkStatus } from "next/link";
const subscribe = () => () => {};
export function ReleaseDate({value}:{value:string}) {
  const zone = useSyncExternalStore(subscribe,()=>Intl.DateTimeFormat().resolvedOptions().timeZone || "Pacific/Auckland",()=>"Pacific/Auckland");
  return <time dateTime={value}>{new Intl.DateTimeFormat("en-NZ",{dateStyle:"medium",timeZone:zone}).format(new Date(value))}</time>;
}
export function Pending() { const {pending}=useLinkStatus(); return pending ? <span role="status"> Loading…</span> : null; }
