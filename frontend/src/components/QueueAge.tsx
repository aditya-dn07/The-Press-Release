"use client";
import {useEffect,useState} from "react";
export default function QueueAge({submitted}:{submitted?:string}){
  const [hours,set]=useState<number>();
  useEffect(()=>{
    if(!submitted)return;
    const update=()=>set(Math.max(0,Math.floor((Date.now()-Date.parse(submitted))/3600000)));
    update();const id=setInterval(update,60000);return ()=>clearInterval(id);
  },[submitted]);
  return hours===undefined?null:<small className={hours>=24?"desk-overdue":""}>{hours<1?"Under 1 hour":hours+"h waiting"}{hours>=24?" · overdue":""}</small>;
}
