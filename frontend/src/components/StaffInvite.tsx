"use client";
import Link from 'next/link';
import {useEffect,useRef,useState} from 'react';
import {useReader} from './ReaderSession';
import {request} from '@/lib/reader-client';
export default function StaffInvite(){
  const token=useRef(''),captured=useRef(false),{me,ready}=useReader(),[message,setMessage]=useState(''),[busy,setBusy]=useState(false);
  // Preserve the captured capability when development Strict Mode replays this effect.
  useEffect(()=>{if(captured.current)return;captured.current=true;token.current=location.hash.slice(1);history.replaceState(null,'',location.pathname);},[]);
  if(!ready)return <p role="status">Loading account…</p>;
  if(!me)return <><p>Sign in with your invited, verified email address, then reopen this invitation link.</p><Link href="/login">Log in</Link></>;
  return <><p>Accepting staff access signs you out and requires MFA on your next login.</p><button disabled={busy} onClick={async()=>{setBusy(true);try{await request('staff/invitations/accept','POST',{token:token.current});location.assign('/admin/login?returnTo=/admin');}catch{setMessage('The invitation could not be accepted. Check its expiry and the invited email address.');}finally{setBusy(false);}}}>{busy?'Accepting…':'Accept staff invitation'}</button><p role="status">{message}</p></>;
}
