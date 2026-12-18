import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {once} from 'node:events';
import {spawn} from 'node:child_process';
import {randomBytes} from 'node:crypto';
import {setTimeout as delay} from 'node:timers/promises';
import {chromium} from '@playwright/test';

// Real built Next, loopback-only simulated sleeping API; no database or provider.
let resumeAt=0, child, browser;
const api=createServer(async(req,res)=>{
  await delay(Math.max(0,resumeAt-Date.now()));
  const path=new URL(req.url,'http://localhost').pathname;
  const data=path==='/public/edition'?{demo:false}
    :['/public/releases','/public/featured'].includes(path)?{items:[],next:null,previous:null}
    :['/public/industries','/public/locations','/public/categories','/public/tags'].includes(path)?[]
    :path==='/public/pages/settings'?{value:null}
    :path==='/public/home'?{sections:null}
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
  browser=await chromium.launch();
  const visitor=await browser.newPage({extraHTTPHeaders:headers});
  const mobile=await browser.newPage({extraHTTPHeaders:headers,viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  resumeAt=Date.now()+9000;
  const started=Date.now();
  const [page,mobilePage,archive]=await Promise.all([
    visitor.goto(origin,{waitUntil:'domcontentloaded'}),
    mobile.goto(origin+'/featured',{waitUntil:'domcontentloaded'}),
    fetch(origin+'/press-releases?q=business',{headers,signal:AbortSignal.timeout(6500)}),
  ]);
  assert.equal(page.status(),200);assert.equal(mobilePage.status(),200);assert.equal(archive.status,200);
  const archiveHtml=await archive.text();
  assert.match(archiveHtml,/Connecting to the newsroom/);
  assert.match(archiveHtml,/<meta name="robots" content="noindex, nofollow"/);
  await Promise.all([visitor,mobile].map(tab=>tab.getByText('Connecting to the newsroom.',{exact:false}).waitFor({timeout:3500})));
  const elapsed=Date.now()-started;
  assert.ok(elapsed<6000,`The visitor waited ${elapsed}ms for the initial page`);
  await Promise.all([
    visitor.getByRole('heading',{name:'All recent business announcements.'}).waitFor({timeout:14000}),
    mobile.getByText('No releases match this selection.').waitFor({timeout:14000}),
  ]);
  assert.equal(await visitor.getByText('Connecting to the newsroom.',{exact:false}).count(),0);
  const missing=await fetch(origin+'/press-releases/not-a-real-release',{headers});
  assert.equal(missing.status,404);
  resumeAt=Date.now()+31000;
  const health=await fetch(origin+'/api/health/ready',{headers,signal:AbortSignal.timeout(65000)});
  assert.equal(health.status,200);assert.deepEqual(await health.json(),{status:'ok'});
  console.info(`PASS: public homepage and archive respond while API sleeps. Homepage opened in ${elapsed}ms and refreshed automatically after a simulated 9-second API wake-up. Article 404 and a 31-second BFF readiness request also passed.`);
}finally{
  await browser?.close();
  if(child&&child.exitCode===null&&child.signalCode===null){const closed=once(child,'close');child.kill();await closed;}
  api.closeAllConnections();await new Promise(resolve=>api.close(resolve));
  if(listener.listening)await new Promise(resolve=>listener.close(resolve));
}
