"use client";
import {useState} from "react";

export default function ArticleActions({url,title}:{url:string;title:string}){
  const [message,setMessage]=useState(""),[manual,setManual]=useState(false);
  async function share(){
    setMessage("");setManual(false);
    try{
      if(navigator.share){await navigator.share({title,url});return;}
      await navigator.clipboard.writeText(url);setMessage("Link copied.");
    }catch(err){
      if((err as Error).name!=="AbortError"){setManual(true);setMessage("Select and copy the link below.");}
    }
  }
  return <div className="story-actions">
    <button type="button" onClick={share}>Share release</button>
    <a href={"mailto:?subject="+encodeURIComponent(title)+"&body="+encodeURIComponent(url)}>Email</a>
    <button type="button" onClick={()=>window.print()}>Print</button>
    {message&&<span role="status">{message}</span>}
    {manual&&<input aria-label="Release URL" readOnly onFocus={e=>e.target.select()} value={url}/>}
  </div>;
}
