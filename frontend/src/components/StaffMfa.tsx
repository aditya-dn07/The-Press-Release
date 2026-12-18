"use client";
import {useState} from 'react';
import {request,returnPath} from '@/lib/reader-client';
import {useHydrated} from '@/lib/use-hydrated';
import type {MfaFormState} from '@/lib/mfa-form-state';
import FieldLabel from "@/components/FieldLabel";
export default function StaffMfa({target='/admin',csrf,initial,setup,result}:{target?:string;csrf:string;initial?:MfaFormState;setup?:string;result?:string}){
  const ready=useHydrated();
  const [message,setMessage]=useState(result?'Verification could not be completed. Use a fresh unused code or try setup again.':''),[busy,setBusy]=useState(false),[uri,setUri]=useState(initial?.uri??''),[codes,setCodes]=useState<string[]>(initial?.codes??[]);
  const hidden=<><input type="hidden" name="_csrf" value={csrf}/><input type="hidden" name="returnTo" value={target}/></>;
  async function begin(){setBusy(true);try{const r=await request<{otpauthUri:string}>('auth/mfa/enrol/begin','POST',{});setUri(r.otpauthUri);setMessage('Add this setup key to your authenticator, then confirm a code.');}catch{setMessage('Setup is unavailable. If already enrolled, verify an existing code.');}finally{setBusy(false);}}
  return <section><p>Staff actions require your authenticator or a single-use backup code.</p><form method="post" action={uri?'/api/auth/mfa/enrol/confirm':'/api/auth/mfa/verify'} className="contact-fields" onSubmit={async e=>{if(!ready||setup&&uri)return;e.preventDefault();if(busy)return;const f=new FormData(e.currentTarget),code=String(f.get('code'));setBusy(true);try{
    if(uri){const r=await request<{backupCodes:string[]}>('auth/mfa/enrol/confirm','POST',{code});setCodes(r.backupCodes);setUri('');setMessage('Enrolled. Store your backup codes securely. Verify with a backup code or the next authenticator code to continue.');}
    else{await request('auth/mfa/verify','POST',f.get('backup')==='on'?{backupCode:code}:{code});window.location.assign(returnPath(new URLSearchParams(location.search).get('returnTo')??'/admin'));}
  }catch{setMessage('Verification failed. Use a fresh unused code and retry.');}finally{setBusy(false);}}}>
    {uri&&<><label>Authenticator setup key<input readOnly autoComplete="off" value={new URL(uri,'https://forms.invalid').searchParams.get('secret')??''}/></label><p>Add this key as a time-based entry in your authenticator. You can also import the setup URI below.</p><label>Authenticator setup URI<textarea readOnly value={uri} rows={4}/></label></>}
    {hidden}{setup&&uri&&<input type="hidden" name="_setup" value={setup}/>}
    <label><FieldLabel>Verification code</FieldLabel><input name="code" required minLength={6} maxLength={22} autoComplete="one-time-code" inputMode="text"/></label>{!uri&&<label className="check-field"><input name="backup" type="checkbox"/>Use a backup code</label>}
    <button disabled={busy}>{busy?'Verifying…':uri?'Confirm enrolment':'Verify MFA'}</button>
  </form><form method="post" action="/api/auth/mfa/enrol/begin" onSubmit={e=>{if(ready){e.preventDefault();void begin();}}}>{hidden}<button disabled={busy||!!uri}>Set up authenticator</button></form>
  {codes.length>0&&<div className="notice"><h2>Save your backup codes</h2><p>Shown once. Each code can be used once.</p><ul>{codes.map(c=><li key={c}><code>{c}</code></li>)}</ul>{ready&&<button onClick={()=>setCodes([])}>I have saved these codes</button>}</div>}<p role="status">{message}</p></section>;
}
