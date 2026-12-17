const {randomBytes,randomUUID}=require('node:crypto');
const {readdirSync,readFileSync}=require('node:fs');
const {join}=require('node:path');
const {fixture}=require('./public-fixture.cjs');
require('dotenv').config({quiet:true});

it('isolates staff login, permits exact aliases and synchronises only the configured administrator with session revocation',async()=>{
  const origin='http://localhost:31338',alias='http://127.0.0.1:31339',previous=process.env.FRONTEND_ALLOWED_ORIGINS;
  process.env.FRONTEND_ALLOWED_ORIGINS=alias;
  const f=await fixture(origin);let db;
  try{
    const {PrismaClient}=await import('../dist/generated/prisma/client.js'),{createAdapter}=await import('../dist/prisma.service.js');
    const {syncEnvironmentAdministrator:sync}=await import('../dist/staff/environment-admin.js');
    const database=new URL(process.env.DATABASE_URL);database.pathname='/'+f.db.connectionParameters.database;
    db=new PrismaClient({adapter:createAdapter(database.href)});
    const post=(path,data,cookie='',candidate=alias)=>fetch(f.base+path,{method:'POST',headers:{origin:candidate,'content-type':'application/json',...(cookie?{cookie}:{})},body:JSON.stringify(data)});
    const reader={email:randomUUID()+'@example.invalid',password:randomBytes(24).toString('base64url'),name:'Registration fixture'};
    expect((await post('/auth/register',reader)).status).toBe(202);
    const mail=readdirSync(f.dir).map(name=>JSON.parse(readFileSync(join(f.dir,name),'utf8'))).find(message=>message.to===reader.email&&message.purpose==='verify_email');
    expect(mail).toBeDefined();expect((await post('/auth/verify-email',{token:new URL(mail.url).hash.slice(1)})).status).toBe(204);
    const login=await post('/auth/login',{email:reader.email,password:reader.password});expect(login.status).toBe(200);
    const readerCookie=login.headers.get('set-cookie').split(';')[0];
    expect((await post('/auth/staff-login',{email:reader.email,password:reader.password},readerCookie)).status).toBe(401);
    expect((await fetch(f.base+'/me',{headers:{cookie:readerCookie}})).status).toBe(200);
    expect((await post('/auth/register',{},'','http://untrusted.example.invalid')).status).toBe(403);
    const preflight=await fetch(f.base+'/auth/login',{method:'OPTIONS',headers:{origin:alias,'access-control-request-method':'POST'}});
    expect(preflight.headers.get('access-control-allow-origin')).toBe(alias);
    await f.db.query('DELETE FROM staff_assignment');
    await expect(sync(db,reader)).rejects.toThrow('ineligible account');
    const owner={email:randomUUID()+'@example.invalid',password:randomBytes(24).toString('base64url'),name:'Environment Administrator'};
    const concurrent=await Promise.all([sync(db,owner),sync(db,owner),sync(db,owner)]);
    expect(concurrent.filter(state=>state==='created')).toHaveLength(1);
    expect((await f.db.query("SELECT count(*)::int AS n FROM audit_event WHERE action='environment_admin_configured'")).rows[0].n).toBe(1);
    const staffLogin=await post('/auth/staff-login',{email:owner.email,password:owner.password});expect(staffLogin.status).toBe(200);
    const ownerCookie=staffLogin.headers.get('set-cookie').split(';')[0];
    const account=await fetch(f.base+'/me',{headers:{cookie:ownerCookie}});expect((await account.json()).session.restricted).toBe(true);
    expect((await fetch(f.base+'/admin/context',{headers:{cookie:ownerCookie}})).status).toBe(403);
    const hash=(await f.db.query('SELECT c."passwordHash" FROM credential c JOIN auth_user u ON u.id=c."userId" WHERE u.email=$1',[owner.email])).rows[0].passwordHash;
    expect(await sync(db,owner)).toBe('unchanged');
    expect((await f.db.query('SELECT c."passwordHash" FROM credential c JOIN auth_user u ON u.id=c."userId" WHERE u.email=$1',[owner.email])).rows[0].passwordHash).toBe(hash);
    await expect(sync(db,{...owner,email:reader.email})).rejects.toThrow('already in use');
    // Pin the existing owner for a separate staff login. No reader credentials,
    // assignments or sessions may migrate to the administrative identity.
    const {environmentAdminSettings}=await import('../dist/staff/environment-admin.js');
    const config=environmentAdminSettings({ADMIN_ENV_ENABLED:'true',ADMIN_EMAIL:reader.email,
      ADMIN_ACCOUNT_EMAIL:owner.email,ADMIN_NAME:owner.name,ADMIN_PASSWORD:owner.password,
      AUTH_SECRET:randomBytes(48).toString('hex')});
    await expect(sync(db,{...config,accountEmail:reader.email})).rejects.toThrow('pinned account');
    expect(await sync(db,config)).toBe('updated');
    const shared=await f.api(true,false,config);
    const signIn=(email,password,path='/auth/staff-login')=>fetch(shared+path,{method:'POST',
      headers:{origin,'content-type':'application/json'},body:JSON.stringify({email,password})});
    const get=(path,cookie)=>fetch(shared+path,{headers:{cookie}});
    expect((await get('/me',ownerCookie)).status).toBe(401);
    expect((await get('/me',readerCookie)).status).toBe(200);
    expect((await get('/admin/context',readerCookie)).status).toBe(403);
    expect((await signIn(reader.email,reader.password)).status).toBe(401);
    expect((await signIn(owner.email,owner.password)).status).toBe(401);
    expect((await signIn(owner.email,owner.password,'/auth/login')).status).toBe(401);
    expect((await signIn(reader.email,owner.password,'/auth/login')).status).toBe(401);
    expect((await signIn(reader.email,reader.password,'/auth/login')).status).toBe(200);
    const success=await signIn(reader.email,owner.password);
    expect(success.status).toBe(200);
    const staffCookie=success.headers.get('set-cookie').split(';')[0];
    expect(await sync(db,config)).toBe('unchanged');
    expect((await get('/admin/context',staffCookie)).status).toBe(200);
    expect((await (await get('/admin/staff',staffCookie)).json()).items).toMatchObject([{email:reader.email,passwordOnlyAdmin:true}]);
    expect((await (await get('/me',staffCookie)).json()).session).toMatchObject({restricted:false,passwordOnlyAdmin:true});
    expect((await f.db.query('SELECT count(*)::int AS n FROM staff_assignment a JOIN auth_user u ON u.id=a."userId" WHERE u.email=$1',[reader.email])).rows[0].n).toBe(0);
    const updated={...owner,password:randomBytes(24).toString('base64url'),email:randomUUID()+'@example.invalid'};
    expect(await sync(db,updated)).toBe('updated');
    expect((await get('/me',staffCookie)).status).toBe(401);
    expect((await fetch(f.base+'/me',{headers:{cookie:ownerCookie}})).status).toBe(401);
    expect((await post('/auth/staff-login',{email:updated.email,password:owner.password})).status).toBe(401);
    expect((await post('/auth/staff-login',{email:updated.email,password:updated.password})).status).toBe(200);
    await f.db.query('UPDATE staff_assignment SET revoked_at=clock_timestamp() WHERE "userId"=(SELECT id FROM auth_user WHERE email=$1)',[updated.email]);
    expect(await sync(db,updated)).toBe('unavailable');
    expect((await post('/auth/staff-login',{email:updated.email,password:updated.password})).status).toBe(401);
    const audit=JSON.stringify((await f.db.query("SELECT \"newValues\" FROM audit_event WHERE action LIKE 'environment_admin_%'")).rows);
    expect(audit).not.toContain(owner.password);expect(audit).not.toContain(updated.password);expect(audit).not.toContain(updated.email);
  }finally{
    if(db)await db.$disconnect();await f.close();
    if(previous===undefined)delete process.env.FRONTEND_ALLOWED_ORIGINS;else process.env.FRONTEND_ALLOWED_ORIGINS=previous;
  }
},120000);
