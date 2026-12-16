"use client";
import Link from "next/link";
import {useState,useEffect,useRef} from "react";
import {request,returnPath} from "@/lib/reader-client";
import {useReader} from "./ReaderSession";
const wording="Email me a periodic digest of new press releases matching my selected interests. You can withdraw this at any time in your account settings.";
export default function AuthForm({mode}:{mode:string}){
  const [message,setMessage]=useState(""),[busy,setBusy]=useState(false),token=useRef(""),capturedMode=useRef<string|null>(null);
  const {refresh}=useReader();
  // Strict Mode replays effects after the address-bar fragment has been removed.
  useEffect(()=>{if((mode==="verify-email"||mode==="reset-password")&&capturedMode.current!==mode){capturedMode.current=mode;token.current=window.location.hash.slice(1);history.replaceState(null,"",window.location.pathname);}},[mode]);
  return <form className="contact-fields" onSubmit={async e=>{
    e.preventDefault();setBusy(true);setMessage("");const f=new FormData(e.currentTarget);
    try{
      if(mode==="register"){await request("auth/register","POST",{name:f.get("name"),email:f.get("email"),password:f.get("password"),newsletter:f.get("newsletter")==="on"});setMessage("If registration is available, a verification link will arrive. Check your email.");}
      else if(mode==="forgot-password"){await request("auth/password-reset/request","POST",{email:f.get("email")});setMessage("If the account is eligible, a reset link will arrive.");}
      else if(mode==="verify-email"){await request("auth/verify-email","POST",{token:token.current});setMessage("Email verified. You can now log in.");}
      else if(mode==="reset-password"){await request("auth/password-reset/confirm","POST",{token:token.current,newPassword:f.get("password")});setMessage("Password reset. You can now log in.");}
      else{
        await request("auth/login","POST",{email:f.get("email"),password:f.get("password")});const signedIn=await refresh();
        const q=new URLSearchParams(location.search),target=returnPath(q.get("returnTo")),save=q.get("save");
        if(signedIn?.session?.restricted){location.assign('/staff/mfa?returnTo='+encodeURIComponent(target==='/reader'?'/admin':target));return;}
        if(save&&/^[a-z0-9-]{1,160}$/.test(save)&&target==="/press-releases/"+save){
          try{await request("reader/saved/"+save,"PUT",{});}catch{setMessage("Signed in. Save failed. Please retry from the article.");setBusy(false);return;}
        }
        location.assign(target);
      }
    }catch{setMessage(mode==="login"?"Unable to sign in with these details.": "The request could not be completed. Check your details and retry.");}
    finally{setBusy(false);}
  }}>
    {mode==="register"&&<label>Display name<input name="name" required maxLength={120} autoComplete="name"/></label>}
    {["register","login","forgot-password"].includes(mode)&&<label>Email<input name="email" type="email" required maxLength={254} autoComplete="email"/></label>}
    {["register","login","reset-password"].includes(mode)&&<label>Password<input name="password" type="password" required minLength={mode==="login"?1:12} maxLength={256} autoComplete={mode==="login"?"current-password":"new-password"}/></label>}
    {mode==="register"&&<><label><span><input type="checkbox" name="newsletter"/>{wording}</span></label><Link href="/privacy">Privacy policy</Link></>}
    <button disabled={busy}>{busy?"Working…":mode==="verify-email"?"Verify email":mode==="register"?"Register":mode==="forgot-password"?"Request reset":mode==="reset-password"?"Reset password":"Log in"}</button>
    <p role="status" aria-live="polite">{message}</p>
    <Link href="/login">Login</Link><Link href="/forgot-password">Forgot password</Link>
  </form>;
}
