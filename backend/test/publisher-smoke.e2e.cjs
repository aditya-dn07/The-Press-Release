const { spawn, execFileSync } = require('node:child_process');
const { once } = require('node:events');
const { randomUUID, randomBytes } = require('node:crypto');
const { setTimeout: delay } = require('node:timers/promises');
const console = require('node:console');
const { Client } = require('pg');
require('dotenv').config({quiet:true});

it('starts the built API and demonstrates publisher isolation, staff denial and database up/down health',async()=>{
  const url=new URL(process.env.DATABASE_URL);
  if(url.hostname!=='127.0.0.1' || !url.port || url.search || url.hash ||
    !((url.pathname==='/press_release' && url.port==='55432') || url.pathname==='/identity_core_test')) throw Error('Local test database required');
  const admin=new Client({connectionString:url.href}),database='test_smoke_'+randomUUID().replaceAll('-','');
  await admin.connect();
  let sql,child,stopped,created=false;
  const secret=randomBytes(48).toString('base64url'),origin='http://localhost:31337',logs=[],messages=[];
  try {
    await admin.query('CREATE DATABASE '+database);
    created=true;
    url.pathname='/'+database;
    const env={...process.env,DATABASE_URL:url.href,NODE_ENV:'test',AUTH_SECRET:secret,
      COOKIE_SECURE:'false',MAIL_TRANSPORT:'test',PORT:'3100',FRONTEND_URL:origin};
    const migrate=()=>execFileSync(process.execPath,['node_modules/prisma/build/index.js','migrate','deploy'],{env,encoding:'utf8',stdio:['ignore','pipe','pipe']});
    const initial=migrate(),second=migrate();
    expect(second).toMatch(/no pending migrations/i);
    console.info(initial.split('\n').filter(line=>/Applying migration|successfully applied/.test(line)).join('\n'));
    console.info(second.split('\n').find(line=>/no pending migrations/i.test(line)).trim());
    sql=new Client({connectionString:url.href});
    await sql.connect();
    // Only compiled modules are imported. IPC capture replaces no production route.
    const source=`
      const {createApplication}=await import('./dist/application.js');
      const {MailPort}=await import('./dist/auth/mail.js');
      const app=await createApplication();
      app.get(MailPort).send=message=>process.send({kind:'mail',message});
      await app.listen(0,'127.0.0.1');
      process.send({kind:'ready',port:app.getHttpServer().address().port});
      process.on('message',async message=>{if(message==='stop'){await app.close();process.exit(0)}});
    `;
    child=spawn(process.execPath,['--input-type=module','--eval',source],{env,stdio:['ignore','pipe','pipe','ipc']});
    stopped=once(child,'exit');
    child.stdout.on('data',data=>logs.push(String(data)));
    child.stderr.on('data',data=>logs.push(String(data)));
    child.on('message',message=>messages.push(message));
    let ready;
    for(let i=0;i<100&&!ready;i++) {
      ready=messages.find(message=>message.kind==='ready');
      if(!ready) await delay(100);
      if(child.exitCode!==null) throw Error('Built API exited');
    }
    expect(ready).toBeDefined();
    const base='http://127.0.0.1:'+ready.port;
    const api=(route,body,session,headers={})=>fetch(base+route,{method:body===undefined?'GET':'POST',
      headers:{Origin:origin,...(body===undefined?{}:{'Content-Type':'application/json'}),
        ...(session?{Cookie:session.cookie,'X-CSRF-Token':session.csrf}:{}),...headers},
      body:body===undefined?undefined:JSON.stringify(body)});
    const canaries=[secret,url.password];
    async function reader() {
      const email=randomUUID()+'@example.invalid',password=randomBytes(24).toString('base64url');
      let r=await api('/auth/register',{email,password,name:'Smoke fixture'});
      expect(r.status).toBe(202); console.info('BUILT POST /auth/register -> '+r.status+' {"accepted":true}');
      let mail;
      for(let i=0;i<100&&!mail;i++) {
        mail=messages.find(message=>message.kind==='mail'&&message.message.to===email);
        if(!mail) await delay(10);
      }
      expect(mail).toBeDefined();
      const token=new URL(mail.message.url).hash.slice(1);
      r=await api('/auth/verify-email',{token});
      expect(r.status).toBe(204); console.info('BUILT POST /auth/verify-email token=[MASKED] -> '+r.status);
      r=await api('/auth/login',{email,password});
      expect(r.status).toBe(200); console.info('BUILT POST /auth/login password=[MASKED] -> '+r.status);
      const cookie=r.headers.get('set-cookie').split(';')[0],csrf=(await r.json()).csrfToken;
      canaries.push(email,password,token,cookie.split('=')[1],csrf);
      console.info('Set-Cookie '+r.headers.get('set-cookie').replace(/=[^;]+;/,'=[MASKED];'));
      return {cookie,csrf};
    }
    const owner=await reader();
    let r=await api('/me',undefined,owner),me=await r.json();
    expect(r.status).toBe(200); console.info('BUILT GET /me -> '+r.status+' role='+me.role+' identity=[FIXTURE] csrfToken=[MASKED]');
    r=await api('/organisations',{name:'Smoke publisher'},owner,{'Idempotency-Key':randomUUID()});
    const org=await r.json();
    expect(r.status).toBe(201);expect(org.verificationStatus).toBe('pending_verification');
    console.info('BUILT POST /organisations -> '+r.status+' verificationStatus='+org.verificationStatus);
    r=await api('/me/organisations',undefined,owner);
    expect(r.status).toBe(200); expect((await r.json())[0].organisation.id).toBe(org.id);
    console.info('BUILT GET /me/organisations -> '+r.status+' memberships=1');
    expect((await (await api('/me',undefined,owner)).json()).id).toBe(me.id);
    const secondReader=await reader();
    r=await api('/organisations/'+org.id,undefined,secondReader);
    expect(r.status).toBe(404);console.info('BUILT second user GET /organisations/:id -> '+r.status+' '+(await r.text()));
    const staffMe=await (await api('/me',undefined,secondReader)).json();
    await sql.query('INSERT INTO staff_assignment ("userId",role) VALUES ($1,$2)',[staffMe.id,'administrator']);
    r=await api('/admin/organisations/'+org.id+'/verify',{note:''},secondReader);
    expect(r.status).toBe(403);console.info('BUILT staff fixture without MFA assurance POST /admin/organisations/:id/verify -> '+r.status);
    // This proves the guard predicate only, never an actual MFA enrolment/challenge.
    await sql.query('UPDATE auth_session SET mfa_verified_at=clock_timestamp() WHERE "userId"=$1',[staffMe.id]);
    r=await api('/admin/organisations/'+org.id+'/verify',{note:''},secondReader);
    expect(r.status).toBe(201);console.info('BUILT staff with TEST-INSERTED assurance POST /admin/organisations/:id/verify -> '+r.status+' (MFA flow blocked)');
    async function health(expected) {
      for(const [route,status,body] of [['/health',200,'ok'],['/health/ready',expected,expected===200?'ok':'degraded']]) {
        const response=await api(route);
        expect(response.status).toBe(status);expect(await response.json()).toEqual({status:body});
        expect(response.headers.get('cache-control')).toBe('no-store');
        console.info('BUILT '+(expected===200?'DB up':'DB unavailable')+' GET '+route+' -> '+status+' '+JSON.stringify({status:body}));
      }
    }
    await health(200);
    try {
      await sql.end();sql=undefined;
      // Isolate the outage to this randomly named disposable database.
      await admin.query('ALTER DATABASE '+database+' ALLOW_CONNECTIONS false');
      await admin.query('SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE datname=$1',[database]);
      await health(503);
    } finally {await admin.query('ALTER DATABASE '+database+' ALLOW_CONNECTIONS true')}
    await health(200);
    for(const value of canaries.filter(Boolean)) expect(logs.join('').includes(value)).toBe(false);
  } finally {
    if(child&&child.exitCode===null) {child.send('stop');await stopped}
    if(sql) await sql.end();
    try {if(created) await admin.query('DROP DATABASE '+database)} finally {await admin.end()}
  }
});
