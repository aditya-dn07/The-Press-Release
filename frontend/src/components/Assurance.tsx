"use client";
import {useCallback,useState} from "react";
import {request,ApiError} from "@/lib/reader-client";
import {Modal} from "./AdminUI";
import FieldLabel from "@/components/FieldLabel";

export function useAssurance(){
  const [prompt,setPrompt]=useState<{finish:(ok:boolean)=>void}|null>(null);
  const [error,setError]=useState(""),[checking,setChecking]=useState(false);
  const assured=useCallback(async <T,>(path:string,method="GET",body?:unknown)=>{
    try{return await request<T>(path,method,body);}
    catch(e){
      if(!(e instanceof ApiError)||e.code!=="step_up_required")throw e;
      setError("");
      const verified=await new Promise<boolean>(finish=>setPrompt({finish}));
      if(!verified)throw e;
      return request<T>(path,method,body);
    }
  },[]);
  function close(ok:boolean){prompt?.finish(ok);setPrompt(null);}
  const modal=prompt&&<Modal title="Verify your identity" onClose={()=>{if(!checking)close(false);}}>
    <form method="post" className="contact-fields" onSubmit={async e=>{
      e.preventDefault();setChecking(true);setError("");
      const form=new FormData(e.currentTarget), code=String(form.get("code")).trim();
      try{await request("auth/mfa/verify","POST",form.has("backup")?{backupCode:code}:{code});close(true);}
      catch(err){setError((err as Error).message);}finally{setChecking(false);}
    }}>
      <p>Enter a current authenticator code to continue your previous action.</p>
      <label><FieldLabel>Verification code</FieldLabel><input name="code" autoComplete="one-time-code" required maxLength={64}/></label>
      <label className="check-field"><input type="checkbox" name="backup"/>Use a backup code</label>
      {error&&<p role="alert">{error}</p>}
      <button disabled={checking}>{checking?"Verifying…":"Verify and continue"}</button>
    </form>
  </Modal>;
  return {assured,modal};
}
