"use client";
import {useState,useTransition} from "react";
import {sendContact} from "./action";
export default function ContactForm(){
  const [pending,start]=useTransition(),[result,setResult]=useState("");
  return <form className="contact-fields" onSubmit={event=>{
    event.preventDefault();const form=event.currentTarget,data=new FormData(form);setResult("");
    start(async()=>{try{const result=await sendContact(data);setResult(result);if(result==="sent")form.reset();}
      catch{setResult("The message could not be sent. Please try again.");}});
  }}>
    <label>Your name<input name="name" autoComplete="name" required maxLength={120}/></label>
    <label>Email address<input type="email" name="email" autoComplete="email" required maxLength={254}/></label>
    <label>Message<textarea name="message" rows={6} required minLength={10} maxLength={4000}/></label>
    <div hidden><label>Website<input name="website" tabIndex={-1} autoComplete="off"/></label></div>
    <label><span><input type="checkbox" name="consent" required/> I agree to be contacted about this enquiry.</span></label>
    <button disabled={pending}>{pending?"Sending…":"Send message"}</button>
    {result==="sent"?<p role="status">Your message has been received.</p>:result&&<p role="alert">{result}</p>}
  </form>;
}
