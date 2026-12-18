"use client";
import {useCms,type Picker} from "@/lib/cms-media";
import dynamic from "next/dynamic";
import {useState} from "react";
import type {Profile, Rich, Figure} from "../../../backend/src/releases/format";

export type EditorProps={
  label:string; profile:Profile; limit:number; text:string; value?:Rich|null;
  onChange?:(text:string,value:Rich)=>void;
  pickImage?:(picker:Picker)=>void;
  name?:string; disabled?:boolean; images?:Figure[]; id?:string; error?:string; required?:boolean;
};
const Canvas=dynamic(()=>import("./RichCanvas"),{
  ssr:false, loading:()=> <div className="rich-loading" aria-live="polite">Loading editor…</div>,
});

// FormData consumers can use the same editor without owning a second copy of its state.
export default function RichTextEditor(props:EditorProps){
  const [local,setLocal]=useState<{text:string;value:Rich}>();
  const library=useCms();
  const state=props.name&&local?local:props;
  return <>
    {props.name&&<>
      <input type="hidden" name={props.name} value={state.text}/>
      {state.value&&<input type="hidden" name={props.name+"Rich"} value={JSON.stringify(state.value)}/>}
    </>}
    <Canvas {...props} {...(props.profile==="page"&&library?{images:library.images,pickImage:library.open}:{})} text={state.text} value={state.value} onChange={(text,value)=>{
      if(props.name)setLocal({text,value});
      props.onChange?.(text,value);
    }}/>
  </>;
}
export function formRich(data:FormData,name:string):Rich|undefined{
  const raw=data.get(name+"Rich");
  return typeof raw==="string"&&raw?JSON.parse(raw):undefined;
}
