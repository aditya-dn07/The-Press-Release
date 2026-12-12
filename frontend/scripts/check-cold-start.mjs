import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {once} from 'node:events';
import {spawn} from 'node:child_process';
import {randomBytes} from 'node:crypto';
import {setTimeout as delay} from 'node:timers/promises';

// Real built Next, loopback-only simulated sleeping API; no database or provider.
let resumeAt=0, child;
const api=createServer(async(req,res)=>{
  await delay(Math.max(0,resumeAt-Date.now()));
  const path=new URL(req.url,'http://localhost').pathname;
  const data=path==='/public/edition'?{demo:false}
    :['/public/releases','/public/featured'].includes(path)?{items:[],next:null,previous:null}
    :path==='/health/ready'?{status:'ok'}:null;
  res.writeHead(data?200:404,{'Content-Type':'application/json','Cache-Control':'no-store'});
  res.end(JSON.stringify(data??{code:'not_found'}));
});
const listener=createServer();
try{
  api.listen(0,'127.0.0.1');listener.listen(0,'127.0.0.1');
  await Promise.all([once(api,'listening'),once(listener,'listening')]);
  const port=listener.address().port;await new Promise(resolve=>listener.close(resolve));
  const origin='http://localhost:'+port;
  child=spawn(process.execPath,['node_modules/next/dist/bin/next','start','--hostname','127.0.0.1','--port',String(port)],{
    env:{...process.env,VERCEL:'1',GATEWAY_SECRET:randomBytes(32).toString('base64url'),
      PUBLIC_API_BASE_URL:'http://127.0.0.1:'+api.address().port,SITE_URL:origin,NEXT_TELEMETRY_DISABLED:'1'},
    stdio:'ignore',windowsHide:true,
  });
  for(let n=0;n<100;n++){
    if(child.exitCode!==null)throw new Error('Native Next exited');
    if((await fetch(origin+'/robots.txt').catch(()=>null))?.ok)break;
    await delay(100);
  }
  const headers={'x-vercel-forwarded-for':'127.0.0.2'};
  resumeAt=Date.now()+9000;
  const page=await fetch(origin,{headers,signal:AbortSignal.timeout(65000)});
  assert.equal(page.status,200);assert.match(await page.text(),/New Zealand press releases/);
  resumeAt=Date.now()+31000;
  const health=await fetch(origin+'/api/health/ready',{headers,signal:AbortSignal.timeout(65000)});
  assert.equal(health.status,200);assert.deepEqual(await health.json(),{status:'ok'});
  console.info('PASS: native production Next survives a 9-second SSR API wake-up and a 31-second BFF wake-up. Simulated loopback delays, not a live Render idle certification.');
}finally{
  if(child&&child.exitCode===null&&child.signalCode===null){const closed=once(child,'close');child.kill();await closed;}
  api.closeAllConnections();await new Promise(resolve=>api.close(resolve));
  if(listener.listening)await new Promise(resolve=>listener.close(resolve));
}
