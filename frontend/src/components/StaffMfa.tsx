"use client";
import {useState} from 'react';
import {request,returnPath} from '@/lib/reader-client';
export default function StaffMfa(){
  const [message,setMessage]=useState(''),[busy,setBusy]=useState(false),[uri,setUri]=useState(''),[codes,setCodes]=useState<string[]>([]);
  async function begin(){setBusy(true);try{const r=await request<{otpauthUri:string}>('auth/mfa/enrol/begin','POST',{});setUri(r.otpauthUri);setMessage('Add this setup key to your authenticator, then confirm a code.');}catch{setMessage('Setup is unavailable. If already enrolled, verify an existing code.');}finally{setBusy(false);}}
  return <section><p>Staff actions require your authenticator or a single-use backup code.</p><form className="contact-fields" onSubmit={async e=>{e.preventDefault();const f=new FormData(e.currentTarget),code=String(f.get('code'));setBusy(true);try{
    if(uri){const r=await request<{backupCodes:string[]}>('auth/mfa/enrol/confirm','POST',{code});setCodes(r.backupCodes);setUri('');setMessage('Enrolled. Store your backup codes securely. Verify with a backup code or the next authenticator code to continue.');}
    else{await request('auth/mfa/verify','POST',f.get('backup')==='on'?{backupCode:code}:{code});window.location.assign(returnPath(new URLSearchParams(location.search).get('returnTo')??'/admin'));}
  }catch{setMessage('Verification failed. Use a fresh unused code and retry.');}finally{setBusy(false);}}}>
    {uri&&<><label>Authenticator setup key<input readOnly autoComplete="off" value={new URL(uri).searchParams.get('secret')??''}/></label><p>Add this key as a time-based entry in your authenticator. You can also import the setup URI below.</p><label>Authenticator setup URI<textarea readOnly value={uri} rows={4}/></label></>}
    <label>Verification code<input name="code" required maxLength={22} autoComplete="one-time-code" inputMode="text"/></label>{!uri&&<label className="check-field"><input name="backup" type="checkbox"/>Use a backup code</label>}
    <button disabled={busy}>{busy?'Verifying…':uri?'Confirm enrolment':'Verify MFA'}</button>
  </form><button disabled={busy||!!uri} onClick={()=>void begin()}>Set up authenticator</button>
  {codes.length>0&&<div className="notice"><h2>Save your backup codes</h2><p>Shown once. Each code can be used once.</p><ul>{codes.map(c=><li key={c}><code>{c}</code></li>)}</ul><button onClick={()=>setCodes([])}>I have saved these codes</button></div>}<p role="status">{message}</p></section>;
}
