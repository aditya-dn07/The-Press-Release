"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ApiError, request } from "@/lib/reader-client";
import PasswordInput from "./PasswordInput";
import styles from "./Directory.module.css";
import FieldLabel from "@/components/FieldLabel";

export default function AddPublisher() {
  const router=useRouter();
  const [open,setOpen]=useState(false),[visible,setVisible]=useState(false),[busy,setBusy]=useState(false);
  const [error,setError]=useState(""),[created,setCreated]=useState<{id:string;name:string}|null>(null);
  function toggle(){
    setVisible(false);setOpen(!open);setCreated(null);setError("");
  }
  return <section className={styles.panel}>
    <div className={styles.heading}>
      <div><h2>Publisher access</h2><p>Create a verified organisation and its owner account together.</p></div>
      <button type="button" aria-expanded={open} disabled={busy} onClick={toggle}>{open?"Cancel":"Add publisher"}</button>
    </div>
    {created&&<p role="status">{created.name} is ready. The owner can sign in at <Link href="/publisher/login">Publisher sign in</Link>. <Link href={"/admin/articles?publisher="+created.id}>View articles</Link></p>}
    {open&&<form method="post" className={styles.create} onSubmit={async e=>{
      e.preventDefault();if(busy)return;
      const form=e.currentTarget;
      setVisible(false);setBusy(true);setError("");
      try{
        const org=await request<{id:string;name:string}>("admin/publishers","POST",Object.fromEntries(new FormData(form)));
        form.reset();setCreated(org);setOpen(false);router.refresh();
      }catch(err){
        setError(err instanceof ApiError&&err.code==="publisher_exists"?"This email is already in use or reserved. No existing account was changed.":
          err instanceof ApiError&&err.status===400?"Check the email, organisation name and password.":err instanceof ApiError?err.message:"Could not confirm creation. Check the directory before retrying.");
      }finally{setBusy(false);}
    }}>
      <label><FieldLabel>Organisation name</FieldLabel><input name="organisation" required maxLength={200} autoComplete="off"/></label>
      <label><FieldLabel>Owner name</FieldLabel><input name="name" required maxLength={120} autoComplete="off"/></label>
      <label><FieldLabel>Owner email</FieldLabel><input type="email" name="email" required maxLength={254} autoComplete="off"/></label>
      <div className="auth-form">
        <PasswordInput name="password" minLength={12} autoComplete="new-password" visible={visible} onToggle={()=>setVisible(!visible)} help="Use at least 12 characters. Share the password privately."/>
      </div>
      <div className={styles.wide}>
        <p>Check the email carefully. This grants immediate publisher access without a verification email or organisation review. Articles still go through editorial review.</p>
        {error&&<p className="admin-error" role="alert">{error}</p>}
        <button disabled={busy}>{busy?"Creating…":"Create publisher"}</button>
      </div>
    </form>}
  </section>;
}
