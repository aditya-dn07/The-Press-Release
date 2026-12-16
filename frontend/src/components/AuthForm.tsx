"use client";
import Link from "next/link";
import {useState,useEffect,useRef} from "react";
import {ApiError,request,returnPath} from "@/lib/reader-client";
import {useReader} from "./ReaderSession";
const wording="Email me a periodic digest of new press releases matching my selected interests. You can withdraw this at any time in your account settings.";
function failure(error:unknown,mode:string){
  if(error instanceof ApiError){
    if(error.status===429)return "Too many attempts. Please wait a moment and try again.";
    if(error.status===503)return mode==="register"||mode==="forgot-password"?"Email verification is temporarily unavailable. Please try again later or contact us.":"Sign-in services are temporarily unavailable. Please try again shortly.";
    if(error.status===403)return "This website address cannot complete the request. Please use the main website or contact us.";
    if(error.status===400&&mode==="register")return "Check your name and email, and use a password with at least 12 characters.";
  }
  return mode==="login"||mode==="staff-login"?"Unable to sign in with these details. Check your email and password.":"The request could not be completed. Check your details and retry.";
}
export default function AuthForm({mode}:{mode:string}){
  const [message,setMessage]=useState(""),[busy,setBusy]=useState(false),[verificationEmail,setVerificationEmail]=useState("");
  const token=useRef(""),capturedMode=useRef<string|null>(null),formRef=useRef<HTMLFormElement>(null);
  const {refresh}=useReader(),login=mode==="login"||mode==="staff-login",staff=mode==="staff-login";
  // Preserve fragment capture when Strict Mode replays this effect.
  useEffect(()=>{if((mode==="verify-email"||mode==="reset-password")&&capturedMode.current!==mode){capturedMode.current=mode;token.current=window.location.hash.slice(1);history.replaceState(null,"",window.location.pathname);}},[mode]);
  async function resend(){
    setBusy(true);setMessage("");
    try{await request("auth/verification/resend","POST",{email:verificationEmail});setMessage("If the account needs verification, a new verification link will arrive. Check your inbox and spam folder.");}
    catch(error){setMessage(failure(error,"register"));}finally{setBusy(false);}
  }
  return <form ref={formRef} className="contact-fields auth-form" onSubmit={async e=>{
    e.preventDefault();setBusy(true);setMessage("");const f=new FormData(e.currentTarget);
    try{
      if(mode==="register"){
        const email=String(f.get("email")).trim().toLowerCase();
        await request("auth/register","POST",{name:f.get("name"),email,password:f.get("password"),newsletter:f.get("newsletter")==="on"});
        setVerificationEmail(email);setMessage("If registration is available, a verification link will arrive. Check your inbox and spam folder, then verify your email before logging in.");
        const password=formRef.current?.elements.namedItem('password');if(password instanceof HTMLInputElement)password.value='';
      }
      else if(mode==="forgot-password"){await request("auth/password-reset/request","POST",{email:f.get("email")});setMessage("If the account is eligible, a reset link will arrive.");}
      else if(mode==="verify-email"){await request("auth/verify-email","POST",{token:token.current});setMessage("Email verified. You can now log in.");}
      else if(mode==="reset-password"){await request("auth/password-reset/confirm","POST",{token:token.current,newPassword:f.get("password")});setMessage("Password reset. You can now log in.");}
      else{
        await request(staff?"auth/staff-login":"auth/login","POST",{email:f.get("email"),password:f.get("password")});
        const signedIn=await refresh();if(!signedIn)throw new Error('Session unavailable');
        const q=new URLSearchParams(location.search),target=returnPath(q.get("returnTo")),save=q.get("save");
        const staffTarget=target==='/admin'||target.startsWith('/admin/')?target:'/admin';
        if(signedIn.session?.restricted){location.assign('/staff/mfa?returnTo='+encodeURIComponent(staff?staffTarget:target==='/reader'?'/admin':target));return;}
        if(staff){location.assign(staffTarget);return;}
        if(save&&/^[a-z0-9-]{1,160}$/.test(save)&&target==="/press-releases/"+save){
          try{await request("reader/saved/"+save,"PUT",{});}catch{setMessage("Signed in. Save failed. Please retry from the article.");return;}
        }
        location.assign(target);
      }
    }catch(error){setMessage(failure(error,mode));}
    finally{setBusy(false);}
  }}>
    {mode==="register"&&<label>Display name<input name="name" required maxLength={120} autoComplete="name"/></label>}
    {(mode==="register"||login||mode==="forgot-password")&&<label>Email<input name="email" type="email" required maxLength={254} autoComplete="email" autoCapitalize="none" spellCheck={false}/></label>}
    {(mode==="register"||login||mode==="reset-password")&&<label><span id="auth-password-label">Password</span><input name="password" type="password" required minLength={login?1:12} maxLength={256} autoComplete={login?"current-password":"new-password"} aria-labelledby="auth-password-label" aria-describedby={!login?'auth-password-help':undefined}/>{!login&&<span className="auth-field-help" id="auth-password-help">Use at least 12 characters.</span>}</label>}
    {mode==="register"&&<><label className="auth-consent"><input type="checkbox" name="newsletter"/><span>{wording}</span></label><Link href="/privacy">Privacy policy</Link></>}
    <button type="submit" disabled={busy} className="auth-submit">{busy?"Working…":mode==="verify-email"?"Verify email":mode==="register"?"Register":mode==="forgot-password"?"Request reset":mode==="reset-password"?"Reset password":"Log in"}</button>
    <p role="status" aria-live="polite" className="auth-feedback">{message}</p>
    {verificationEmail&&<button type="button" className="auth-resend" disabled={busy} onClick={()=>void resend()}>Resend verification email</button>}
    <div className="auth-links">
      {staff?<><Link href="/login">Reader sign in</Link><p>For staff account recovery, contact another administrator.</p></>:<>
        {!login&&<Link href="/login">Login</Link>}{mode!=="register"&&<Link href="/register">Create an account</Link>}
        {mode!=="forgot-password"&&<Link href="/forgot-password">Forgot password</Link>}
        {login&&<Link href="/admin/login" className="auth-staff-link">Staff sign in</Link>}
      </>}
    </div>
  </form>;
}
