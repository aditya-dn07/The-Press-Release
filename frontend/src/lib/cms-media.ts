"use client";
import {createContext,useContext} from "react";
import type {Figure} from "../../../backend/src/releases/format";
import type {MediaLimits} from "./client-media";
export type CmsImage=Figure & {
  publicId:string;revision:number;sizeBytes:number;createdAt:string;used:boolean;live:string[];drafts:string[];
};
export type Library={
  items:CmsImage[];usage:{assets:number;storageBytes:number};limits:MediaLimits;
  rights:{version:string;wording:string};
};
export type Picker={used:string[];insert:(id:string)=>void};
export const CmsContext=createContext<{
  images:CmsImage[];revisions:Record<string,number>;open:(picker:Picker)=>void;
}|null>(null);
export function useCms(){return useContext(CmsContext);}
