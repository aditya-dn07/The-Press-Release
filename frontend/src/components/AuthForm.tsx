"use client";
import {useState,useEffect,useRef} from "react";
import {ApiError,request,returnPath} from "@/lib/reader-client";
import {useHydrated} from "@/lib/use-hydrated";
import {useReader} from "./ReaderSession";
import PasswordInput from "./PasswordInput";
import FieldLabel from "@/components/FieldLabel";
import { NavigationLink as Link } from "./ReleaseNavigation";
const wording="Email me a periodic digest of new press releases matching my selected interests. You can withdraw this at any time in your account settings.";
export type AuthQuery = Record<string, string | string[] | undefined>;
const endpoints: Record<string,string> = {login:'auth/login','publisher-login':'auth/login','staff-login':'auth/staff-login',register:'auth/register','publisher-register':'auth/register','forgot-password':'auth/password-reset/request','verify-email':'auth/verify-email','reset-password':'auth/password-reset/confirm'};
function submitted(result: AuthQuery[string], mode: string) {
  if(result==='accepted') return isRegistration(mode)?'If registration is available, a verification link will arrive. Check your inbox and spam folder, then verify your email before logging in.':mode==='forgot-password'?'If the account is eligible, a reset link will arrive.':mode==='verify-email'?'Email verified. You can now log in.':'Password reset. You can now log in.';
  if(result==='resent')return 'If the account needs verification, a new verification link will arrive. Check your inbox and spam folder.';
  if(result==='invalid'&&(mode==='verify-email'||mode==='reset-password'))return 'Check the code from your email and request a fresh link if it has expired.';
  const statuses: Record<string,number>={invalid:400,credentials:401,forbidden:403,limited:429,unavailable:503};
  return typeof result==='string'&&Object.hasOwn(statuses,result)?failure(new ApiError('',statuses[result]),mode):'';
}
function isLogin(mode:string){
  return mode==="login"||mode==="publisher-login"||mode==="staff-login";
}
function isRegistration(mode:string){
  return mode==="register"||mode==="publisher-register";
}
function workspaceTarget(target:string,root:string){
  const {origin,pathname}=new URL(target,location.origin);
  if(origin!==location.origin||pathname===root+"/login"||pathname===root+"/login/")return root;
  return pathname===root||pathname.startsWith(root+"/")?target:root;
}
function failure(error:unknown,mode:string){
  if(error instanceof ApiError){
    if(error.status===429)return "Too many attempts. Please wait a moment and try again.";
    if(error.status>=500)return isRegistration(mode)||mode==="forgot-password"?"Email verification is temporarily unavailable. Please try again later or contact us.":"Sign-in services are temporarily unavailable. Please try again shortly.";
    if(error.status===403)return "This website address cannot complete the request. Please use the main website or contact us.";
    if(error.status===400&&isRegistration(mode))return "Check your name and email, and use a password with at least 12 characters.";
    if(error.status===401&&mode==="staff-login")return "Unable to sign in with these details. Check your staff email and password. If your browser filled them in, make sure it selected your staff account.";
    if(error.status===401&&isLogin(mode))return "Unable to sign in with these details. Check your email and password.";
    if(error.status===400&&isLogin(mode))return "Enter a valid email address and password.";
  }
  if(error instanceof TypeError)return "Unable to connect. Check your internet connection and try again.";
  return isLogin(mode)?"We could not complete sign-in. Please try again.":"The request could not be completed. Check your details and retry.";
}
export default function AuthForm({mode,query={}}:{mode:string;query?:AuthQuery}){
  const ready=useHydrated();
  const [showPassword,setShowPassword]=useState(false);
  const [message,setMessage]=useState(()=>submitted(query.result,mode)),[busy,setBusy]=useState(false),[verificationEmail,setVerificationEmail]=useState("");
  const [token,setToken]=useState('');
  const capturedMode=useRef<string|null>(null),formRef=useRef<HTMLFormElement>(null);
  const {refresh}=useReader(),login=isLogin(mode),registration=isRegistration(mode),staff=mode==="staff-login",publisher=mode==="publisher-login";
  const publisherRegistration=mode==="publisher-register";
  const section=staff?"admin":publisher?"publisher":"reader";
  const prefix=staff||publisher?section+"-":"";
  // Preserve fragment capture when Strict Mode replays this effect.
  const codeMode=mode==='verify-email'||mode==='reset-password';
  useEffect(()=>{if(codeMode&&capturedMode.current!==mode){capturedMode.current=mode;const code=window.location.hash.slice(1);if(code)history.replaceState(null,"",window.location.pathname+window.location.search);void Promise.resolve().then(()=>setToken(code));}},[codeMode,mode]);
  async function resend(){
    setBusy(true);setMessage("");
    try{await request("auth/verification/resend","POST",{email:verificationEmail});setMessage("If the account needs verification, a new verification link will arrive. Check your inbox and spam folder.");}
    catch(error){setMessage(failure(error,"register"));}finally{setBusy(false);}
  }
  return <form ref={formRef} method="post" action={'/api/'+endpoints[mode]} className="contact-fields auth-form" onSubmit={async e=>{
    if(!ready)return;
    e.preventDefault();
    if(busy)return;
    setShowPassword(false);setBusy(true);setMessage("");const f=new FormData(e.currentTarget);
    try{
      if(registration){
        const email=String(f.get("email")).trim().toLowerCase();
        await request("auth/register","POST",{name:f.get("name"),email,password:f.get("password"),newsletter:f.get("newsletter")==="on"});
        setVerificationEmail(email);setMessage("If registration is available, a verification link will arrive. Check your inbox and spam folder, then verify your email before logging in.");
        const password=formRef.current?.elements.namedItem('password');if(password instanceof HTMLInputElement)password.value='';
      }
      else if(mode==="forgot-password"){await request("auth/password-reset/request","POST",{email:f.get("email")});setMessage("If the account is eligible, a reset link will arrive.");}
      else if(mode==="verify-email"){await request("auth/verify-email","POST",{token:String(f.get('token')??'').trim()});setMessage("Email verified. You can now log in.");}
      else if(mode==="reset-password"){await request("auth/password-reset/confirm","POST",{token:String(f.get('token')??'').trim(),newPassword:f.get("password")});setMessage("Password reset. You can now log in.");}
      else{
        await request(staff?"auth/staff-login":"auth/login","POST",{email:f.get(prefix+"email"),password:f.get(prefix+"password")});
        const signedIn=await refresh();if(!signedIn){setMessage("Your sign-in was accepted, but we could not confirm your session. Please try again with cookies enabled for this website.");return;}
        const q=new URLSearchParams(location.search),target=returnPath(q.get("returnTo")),save=q.get("save");
        if(signedIn.session?.restricted){location.assign('/staff/mfa?returnTo='+encodeURIComponent(workspaceTarget(target,'/admin')));return;}
        if(staff||publisher){location.assign(workspaceTarget(target,staff?'/admin':'/publisher'));return;}
        if(save&&/^[a-z0-9-]{1,160}$/.test(save)&&target==="/press-releases/"+save){
          try{await request("reader/saved/"+save,"PUT",{});}catch{setMessage("Signed in. Save failed. Please retry from the article.");return;}
        }
        location.assign(target);
      }
    }catch(error){setMessage(failure(error,mode));}
    finally{setBusy(false);}
  }}>
    {(publisher||publisherRegistration)&&<input type="hidden" name="entry" value="publisher"/>}
    {login&&typeof query.returnTo==='string'&&<input type="hidden" name="returnTo" value={returnPath(query.returnTo)}/>}
    {login&&typeof query.save==='string'&&/^[a-z0-9-]{1,160}$/.test(query.save)&&<input type="hidden" name="save" value={query.save}/>}
    {(mode!=='verify-email'||!token)&&<p className="auth-required-note"><span className="required-mark" aria-hidden="true"/> Required fields</p>}
    {registration&&<label><FieldLabel>Display name</FieldLabel><input name="name" required pattern=".*\S.*" maxLength={120} autoComplete="name"/></label>}
    {(registration||login||mode==="forgot-password")&&<label><FieldLabel>Email</FieldLabel><input name={prefix+"email"} type="email" required maxLength={254} autoComplete={login?"section-"+section+" username":"email"} autoCapitalize="none" spellCheck={false}/></label>}
    {codeMode&&(token?<input type="hidden" name="token" value={token}/>:<label><FieldLabel>Code from your email</FieldLabel><input name="token" required minLength={43} maxLength={43} pattern="[A-Za-z0-9_\-]{43}" autoComplete="one-time-code" autoCapitalize="none" spellCheck={false}/><span className="auth-field-help">Copy the code from the email or the part of its link after #.</span></label>)}
    {(registration||login||mode==="reset-password")&&<PasswordInput visible={showPassword} onToggle={ready?()=>setShowPassword(value=>!value):undefined} name={prefix+"password"} minLength={login?1:12} autoComplete={login?"section-"+section+" current-password":"new-password"} help={!login?"Use at least 12 characters.":undefined}/>}
    {mode==="register"&&<label className="auth-consent"><input type="checkbox" name="newsletter"/><span>{wording}</span></label>}
    {registration&&<Link href="/privacy">Privacy policy</Link>}
    <button type="submit" disabled={busy} className="auth-submit">{busy?"Working…":mode==="verify-email"?"Verify email":registration?"Register":mode==="forgot-password"?"Request reset":mode==="reset-password"?"Reset password":"Log in"}</button>
    <p role="status" aria-live="polite" className="auth-feedback">{message}</p>
    {verificationEmail&&<button type="button" className="auth-resend" disabled={busy} onClick={()=>void resend()}>Resend verification email</button>}
    {registration&&(query.result==='accepted'||query.result==='resent')&&<noscript><button type="submit" formAction="/api/auth/verification/resend" formNoValidate>Resend verification email</button></noscript>}
    <div className="auth-links">
      {staff?<><Link href="/login">Reader sign in</Link><p>For account recovery, contact the site owner.</p></>:<>
        {!login&&(publisherRegistration?<Link href="/publisher/login">Publisher sign in</Link>:<Link href="/login">Reader sign in</Link>)}
        {!registration&&<Link href={publisher?"/publisher/register":"/register"}>{login?(publisher?"Create a publisher account":"Create a reader account"):"Create an account"}</Link>}
        {mode!=="forgot-password"&&<Link href="/forgot-password">Forgot password</Link>}
        {mode==="verify-email"&&<Link href="/publisher/login">Publisher sign in</Link>}
      </>}
    </div>
  </form>;
}
