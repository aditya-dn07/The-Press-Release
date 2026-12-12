"use server";
import {headers} from "next/headers";
import {apiOrigin} from "@/lib/public-api";
import {serverApiHeaders,serverApiSignal} from '@/lib/server-api-headers';

export async function sendContact(form:FormData) {
  const origin=(await headers()).get("origin");
  if(!origin) return "The message could not be sent. Reload and try again.";
  try {
    const res=await fetch(apiOrigin()+"/contact",{method:"POST",headers:await serverApiHeaders('POST','/contact',{"Content-Type":"application/json",Origin:origin}),
      redirect:"error",signal:serverApiSignal(),
      body:JSON.stringify({name:form.get("name"),email:form.get("email"),message:form.get("message"),website:form.get("website"),consent:form.get("consent")==="on"})});
    if(res.status===204) return "sent";
    if(res.status===429) return "Too many messages. Wait a minute and try again.";
    if(res.status===400) return "Check your name, email, consent and message length.";
  } catch { /* The form remains available for retry. */ }
  return "The message could not be sent. Please try again.";
}
