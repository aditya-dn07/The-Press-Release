const {randomBytes,randomUUID}=require('node:crypto');
const {fixture}=require('./public-fixture.cjs');
require('dotenv').config({quiet:true});

it('opens the managed owner dashboard with password assurance, keeps other staff restricted, and rechecks changed credentials and grants',async()=>{
  const origin='http://localhost:31341',f=await fixture(origin);let client;
  try{
    const owner=await f.passwordOnlyOwner();
    const post=(base,path,data,cookie='',csrf)=>fetch(base+path,{method:'POST',headers:{origin,'content-type':'application/json',...(cookie?{cookie}:{}),...(csrf?{'x-csrf-token':csrf}:{})},body:JSON.stringify(data)});
    const get=(base,path,cookie)=>fetch(base+path,{headers:{cookie}});
    expect((await post(owner.base,'/auth/staff-login',{email:owner.email,password:randomUUID()})).status).toBe(401);
    const login=await post(owner.base,'/auth/staff-login',{email:owner.email,password:owner.password});expect(login.status).toBe(200);
    const cookie=login.headers.get('set-cookie').split(';')[0],csrf=(await login.json()).csrfToken;
    const me=await (await get(owner.base,'/me',cookie)).json();
    expect(me.session).toMatchObject({restricted:false,assuranceLevel:'password',mfaVerifiedAt:null,passwordOnlyAdmin:true});
    expect((await (await get(owner.base,'/admin/context',cookie)).json()).administrator).toBe(true);
    for(const path of ['dashboard','releases','organisations','staff','taxonomy','guidelines','readers','audit'])expect((await get(owner.base,'/admin/'+path,cookie)).status).toBe(200);
    expect((await get(f.base,'/admin/context',cookie)).status).toBe(403); // Opt-in is required on the serving API too.
    expect((await post(owner.base,'/staff/invitations',{email:randomUUID()+'@example.invalid',role:'editor'},cookie)).status).toBe(403);
    expect((await post(owner.base,'/staff/invitations',{email:randomUUID()+'@example.invalid',role:'editor'},cookie,csrf)).status).toBe(202);
    const id=(await f.db.query('SELECT id FROM auth_user WHERE email=$1',[owner.email])).rows[0].id;
    // A different Administrator does not inherit the environment owner's password-only policy.
    const other={email:randomUUID()+'@example.invalid',password:randomBytes(24).toString('base64url'),name:'Other administrator'};
    await post(owner.base,'/auth/register',other);
    await f.db.query('UPDATE auth_user SET "emailVerifiedAt"=clock_timestamp() WHERE email=$1',[other.email]);
    await f.db.query('INSERT INTO staff_assignment ("userId",role) SELECT id,$1 FROM auth_user WHERE email=$2',['administrator',other.email]);
    const otherLogin=await post(owner.base,'/auth/staff-login',{email:other.email,password:other.password});
    const otherCookie=otherLogin.headers.get('set-cookie').split(';')[0];
    expect((await (await get(owner.base,'/me',otherCookie)).json()).session).toMatchObject({restricted:true,passwordOnlyAdmin:false});
    expect((await get(owner.base,'/admin/context',otherCookie)).status).toBe(403);
    const {PrismaClient}=await import('../dist/generated/prisma/client.js'),{createAdapter}=await import('../dist/prisma.service.js');
    const {syncEnvironmentAdministrator}=await import('../dist/staff/environment-admin.js');
    const url=new URL(process.env.DATABASE_URL);url.pathname='/'+f.db.connectionParameters.database;
    client=new PrismaClient({adapter:createAdapter(url.href)});
    const next={...owner,email:randomUUID()+'@example.invalid',password:randomBytes(24).toString('base64url')};
    expect(await syncEnvironmentAdministrator(client,next)).toBe('updated');
    expect((await get(owner.base,'/me',cookie)).status).toBe(401);
    const restarted=await f.api(true,false,next);
    expect((await post(restarted,'/auth/staff-login',{email:owner.email,password:owner.password})).status).toBe(401);
    const updated=await post(restarted,'/auth/staff-login',{email:next.email,password:next.password});expect(updated.status).toBe(200);
    const updatedCookie=updated.headers.get('set-cookie').split(';')[0],updatedCsrf=(await updated.json()).csrfToken;
    expect((await get(restarted,'/admin/context',updatedCookie)).status).toBe(200);
    expect((await post(restarted,'/auth/logout',{},updatedCookie,updatedCsrf)).status).toBe(204);
    expect((await get(restarted,'/me',updatedCookie)).status).toBe(401);
    const last=await post(restarted,'/auth/staff-login',{email:next.email,password:next.password}),lastCookie=last.headers.get('set-cookie').split(';')[0];
    await f.db.query('UPDATE staff_assignment SET revoked_at=clock_timestamp() WHERE "userId"=$1',[id]);
    expect((await get(restarted,'/admin/context',lastCookie)).status).toBe(403);
    expect((await post(restarted,'/auth/staff-login',{email:next.email,password:next.password})).status).toBe(401);
  }finally{if(client)await client.$disconnect();await f.close();}
},120000);
