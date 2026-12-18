"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";

export default function PublicWakeup() {
  const router=useRouter();
  const [waiting,setWaiting]=useState(true);
  const [refreshing,startRefresh]=useTransition();

  useEffect(()=>{
    const controller=new AbortController();
    const signal=AbortSignal.any([controller.signal,AbortSignal.timeout(65000)]);
    let retry: ReturnType<typeof setTimeout>|undefined;
    async function probe(attempt: number) {
      try {
        const response=await fetch('/api/health/ready',{cache:'no-store',signal});
        if(!response.ok) {
          await response.body?.cancel().catch(()=>{});
          throw new Error('API unavailable');
        }
        if((await response.json()).status!=='ok')throw new Error('API unavailable');
        if(controller.signal.aborted)return;
        setWaiting(false);
        startRefresh(()=>router.refresh());
      } catch {
        if(controller.signal.aborted)return;
        if(attempt===0&&!signal.aborted)retry=setTimeout(()=>void probe(1),4000);
        else setWaiting(false);
      }
    }
    void probe(0);
    return ()=>{controller.abort();clearTimeout(retry);};
  },[router]);

  return <section className="public-wakeup" aria-label="Live content status">
    <meta name="robots" content="noindex, nofollow"/>
    <p role="status">{waiting?'Connecting to the newsroom. Live content will appear here when it is ready.'
      :refreshing?'Loading live content…':'Live content is taking longer than expected. Reload to try again.'}</p>
    <a href="">Reload this page</a>
  </section>;
}
