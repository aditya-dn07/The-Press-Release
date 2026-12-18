"use client";
import {useState,useTransition} from "react";
import {useHydrated} from "@/lib/use-hydrated";
import {sendContact} from "./action";
import FieldLabel from "@/components/FieldLabel";
export default function ContactForm({feedback=''}:{feedback?:string}){
  const ready=useHydrated();
  const [pending,start]=useTransition(),[result,setResult]=useState(feedback);
  return <form method="post" action="/api/contact" className="contact-fields" onSubmit={event=>{
    if(!ready)return;
    event.preventDefault();
    if(pending)return;
    const form=event.currentTarget,data=new FormData(form);setResult("");
    start(async()=>{try{const result=await sendContact(data);setResult(result);if(result==="sent")form.reset();}
      catch{setResult("The message could not be sent. Please try again.");}});
  }}>
    <label><FieldLabel>Your name</FieldLabel><input name="name" autoComplete="name" required pattern=".*\S.*" maxLength={120}/></label>
    <label><FieldLabel>Email address</FieldLabel><input type="email" name="email" autoComplete="email" required maxLength={254}/></label>
    <label><FieldLabel>Message</FieldLabel><textarea name="message" rows={6} required minLength={10} maxLength={4000}/></label>
    <div hidden><label>Website<input name="website" tabIndex={-1} autoComplete="off"/></label></div>
    <label><span><input type="checkbox" name="consent" required/> <FieldLabel>I agree to be contacted about this enquiry.</FieldLabel></span></label>
    <button disabled={pending}>{pending?"Sending…":"Send message"}</button>
    {result==="sent"?<p role="status">Your message has been received.</p>:result&&<p role="alert">{result}</p>}
  </form>;
}
