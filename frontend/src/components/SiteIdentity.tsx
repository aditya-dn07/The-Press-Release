"use client";
import {createContext,useContext} from 'react';
import {defaults} from '@/lib/content';
const Identity=createContext(defaults);
export function SiteIdentity({value,children}:{value:typeof defaults;children:React.ReactNode}){
  return <Identity.Provider value={value}>{children}</Identity.Provider>;
}
export const useIdentity=()=>useContext(Identity);
