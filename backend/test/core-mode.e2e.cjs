const {spawn}=require('node:child_process');
const {once}=require('node:events');
const {createServer}=require('node:net');
const {randomBytes}=require('node:crypto');
const {readdirSync}=require('node:fs');
const {setTimeout:delay}=require('node:timers/promises');
const {fixture}=require('./public-fixture.cjs');
require('dotenv').config({quiet:true});

it('serves the real production API with mail and Redis disabled while retaining database and auth gates',async()=>{
  const origin='https://app.example.invalid',f=await fixture(origin);
  let child;
  try{
    const listener=createServer();listener.listen(0,'127.0.0.1');await once(listener,'listening');
    const port=listener.address().port;await new Promise(resolve=>listener.close(resolve));
    const database=new URL(process.env.DATABASE_URL);database.pathname='/'+f.db.connectionParameters.database;
    const env={...process.env,NODE_ENV:'production',PORT:String(port),FRONTEND_URL:origin,
      DATABASE_URL:database.href,REDIS_ENABLED:'false',MAIL_TRANSPORT:'disabled',SHOW_DEMO_CONTENT:'false',COOKIE_SECURE:'true',ADMIN_ENV_ENABLED:'false',
      AUTH_SECRET:randomBytes(48).toString('base64url'),MFA_ENCRYPTION_KEY:randomBytes(32).toString('base64url'),GATEWAY_SECRET:randomBytes(32).toString('base64url')};
    delete env.REDIS_URL;delete env.RESEND_API_KEY;delete env.MAIL_FROM;
    child=spawn(process.execPath,['dist/main.js'],{env,stdio:'ignore',windowsHide:true});
    const base='http://127.0.0.1:'+port;
    let ready=false;
    for(let n=0;n<150;n++){
      if(child.exitCode!==null)throw new Error('Production core API exited');
      if((await fetch(base+'/health/ready').catch(()=>null))?.ok){ready=true;break;}
      await delay(100);
    }
    expect(ready).toBe(true);
    for(const path of ['/health','/health/ready']){const response=await fetch(base+path);expect(response.status).toBe(200);expect(await response.json()).toEqual({status:'ok'});}
    const edition=await fetch(base+'/public/edition');expect(edition.status).toBe(200);expect(await edition.json()).toMatchObject({demo:false});
    const releases=await fetch(base+'/public/releases');expect(releases.status).toBe(200);expect(Array.isArray((await releases.json()).items)).toBe(true);
    expect((await fetch(base+'/auth/sessions')).status).toBe(401);
    const users=(await f.db.query('SELECT count(*)::int AS n FROM auth_user')).rows[0].n;
    const outbox=readdirSync(f.dir).length;
    for(const path of ['/auth/register','/auth/verification/resend','/auth/password-reset/request','/contact']){
      const email='unknown@example.invalid';
      const input=path==='/contact'?{email,name:'Core fixture',message:'A valid contact enquiry.',consent:true}
        :path==='/auth/register'?{email,name:'Core fixture',password:randomBytes(24).toString('base64url')}:{email};
      const response=await fetch(base+path,{method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify(input)});
      expect(response.status).toBe(503);expect(await response.json()).toMatchObject({code:'service_unavailable'});
    }
    expect((await f.db.query('SELECT count(*)::int AS n FROM auth_user')).rows[0].n).toBe(users);
    expect(readdirSync(f.dir).length).toBe(outbox);
  }finally{
    if(child&&child.exitCode===null&&child.signalCode===null){const closed=once(child,'close');child.kill();await closed;}
    await f.close();
  }
},120000);
