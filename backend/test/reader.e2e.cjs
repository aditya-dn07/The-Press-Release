const {fixture}=require('./public-fixture.cjs');
const {beforeEach}=require('@jest/globals');
const {randomUUID,randomBytes}=require('node:crypto');
const fs=require('node:fs'),path=require('node:path');
let f,base,a,b;
const origin='http://localhost:32179';
const password=randomBytes(24).toString('base64url');
async function call(path,method='GET',body,actor=a,extra={}){
  return fetch(base+'/'+path,{method,headers:{Origin:origin,'Content-Type':'application/json',...(actor?{Cookie:actor.cookie,'X-CSRF-Token':actor.csrf}:{}),...extra},
    body:body===undefined?undefined:JSON.stringify(body)});
}
async function user(newsletter=false){
  const email=randomUUID()+'@example.invalid',name='Reader '+randomUUID();
  expect((await call('auth/register','POST',{email,name,password,newsletter},null)).status).toBe(202);
  const msg=fs.readdirSync(f.dir).map(file=>JSON.parse(fs.readFileSync(path.join(f.dir,file),'utf8'))).find(m=>m.to===email);
  expect((await call('auth/verify-email','POST',{token:new URL(msg.url).hash.slice(1)},null)).status).toBe(204);
  const login=await call('auth/login','POST',{email,password},null);
  return {email,name,cookie:login.headers.get('set-cookie').split(';')[0],csrf:(await login.json()).csrfToken,
    id:(await f.db.query('SELECT id FROM auth_user WHERE email=$1',[email])).rows[0].id};
}
beforeAll(async()=>{process.env.READER_SAVED_LIMIT='2';process.env.READER_FOLLOW_LIMIT='2';f=await fixture(origin);base=f.base;});
beforeEach(async()=>{base=await f.api(true);a=await user();b=await user(true);});
afterAll(async()=>{delete process.env.READER_SAVED_LIMIT;delete process.env.READER_FOLLOW_LIMIT;if(f)await f.close();});
it('isolates own profile, saved, follows and preferences; rejects actor input and CSRF-less writes',async()=>{
  expect((await call('reader/profile','PATCH',{name:'Changed',region:'auckland'})).status).toBe(200);
  expect((await (await call('reader/profile','GET',undefined,b)).json()).name).toBe(b.name);
  expect((await call('reader/profile','PATCH',{name:'Bad',region:null,userId:b.id})).status).toBe(400);
  for(const p of ['reader/profile?userId='+b.id,'reader/saved?userId='+b.id])expect((await call(p)).status).toBe(400);
  expect((await call('reader/profile','GET',undefined,a,{'x-user-id':b.id})).status).toBe(400);
  expect((await call('reader/saved/demo-bulletin-01','PUT',{},a,{'X-CSRF-Token':''})).status).toBe(403);
  expect((await call('reader/profile','GET',undefined,null)).status).toBe(401);
});
it('handles ten parallel duplicate saves and follows, deletion idempotency, caps and batch bound',async()=>{
  const save=await Promise.all(Array.from({length:10},()=>call('reader/saved/demo-bulletin-01','PUT',{})));
  expect(save.every(r=>r.status===204)).toBe(true);
  const follow=await Promise.all(Array.from({length:10},()=>call('reader/follows/company/demo-field-studio','PUT',{})));
  expect(follow.every(r=>r.status===204)).toBe(true);
  expect((await f.db.query('SELECT * FROM "Bookmark" WHERE "userId"=$1',[a.id])).rowCount).toBe(1);
  expect((await f.db.query('SELECT * FROM "Follow" WHERE "userId"=$1',[a.id])).rowCount).toBe(1);
  expect((await (await call('reader/saved','GET',undefined,b)).json()).items).toEqual([]);
  expect((await (await call('reader/follows','GET',undefined,b)).json()).items).toEqual([]);
  expect((await call('reader/saved/demo-bulletin-02','PUT',{})).status).toBe(204);
  expect((await call('reader/saved/demo-bulletin-03','PUT',{})).status).toBe(409);
  expect((await call('reader/follows/industry/technology','PUT',{})).status).toBe(204);
  expect((await call('reader/follows/location/auckland','PUT',{})).status).toBe(409);
  expect((await call('reader/saved/lookup','POST',{releases:Array(51).fill('demo-bulletin-01')})).status).toBe(400);
  expect(await (await call('reader/saved/lookup','POST',{releases:['demo-bulletin-01']})).json()).toEqual({saved:['demo-bulletin-01']});
  for(let n=0;n<2;n++)expect((await call('reader/saved/demo-bulletin-35','DELETE',{})).status).toBe(204);
});
it('hides unavailable saves and rejects private targets, restores saved data on republication',async()=>{
  for(const slug of ['demo-private-draft','demo-private-scheduled','demo-private-withdrawn','missing']){
    expect((await call('reader/saved/'+slug,'PUT',{})).status).toBe(404);
  }
  for(const target of ['company/missing','industry/missing','location/missing'])expect((await call('reader/follows/'+target,'PUT',{})).status).toBe(404);
  await call('reader/saved/demo-bulletin-01','PUT',{});
  await call('reader/follows/company/demo-field-studio','PUT',{});
  await f.db.query('UPDATE organisation SET "verificationStatus"=\'suspended\' WHERE slug=\'demo-field-studio\'');
  try{
    expect((await call('reader/follows/company/demo-field-studio','PUT',{})).status).toBe(404);
    const list=await (await call('reader/saved')).json();expect(list.items).toHaveLength(1);
    expect(Object.keys(list.items[0]).sort()).toEqual(['reference','savedAt','unavailable']);
    const exported=await (await call('reader/export','POST',{password})).json();
    expect(Object.keys(exported.saved[0]).sort()).toEqual(['savedAt','unavailable']);
    expect((await (await call('reader/feed')).json()).items).toEqual([]);
    expect(await (await call('reader/counts')).json()).toEqual({saved:0,followed:0});
  }finally{await f.db.query('UPDATE organisation SET "verificationStatus"=\'verified\' WHERE slug=\'demo-field-studio\'');}
  expect((await (await call('reader/saved')).json()).items[0].title).toBeTruthy();
  await f.db.query('UPDATE "Release" SET status=\'Withdrawn/Unpublished\' WHERE slug=\'demo-bulletin-01\'');
  try{
    const unavailable=(await (await call('reader/saved')).json()).items[0];
    expect((await call('reader/saved-reference/'+unavailable.reference,'DELETE',{})).status).toBe(204);
  }finally{await f.db.query('UPDATE "Release" SET status=\'Published\' WHERE slug=\'demo-bulletin-01\'');}
});
it('appends consent events atomically and prevents edits; unselected registration creates none',async()=>{
  expect((await f.db.query('SELECT * FROM "ConsentEvent" WHERE "userId"=$1',[a.id])).rowCount).toBe(0);
  expect((await f.db.query('SELECT * FROM "ConsentEvent" WHERE "userId"=$1',[b.id])).rowCount).toBe(1);
  for(const on of [true,true,false])expect((await call('reader/preferences','PATCH',{topics:['research'],alertFrequency:'weekly',newsletterOptIn:on})).status).toBe(200);
  const events=await f.db.query('SELECT * FROM "ConsentEvent" WHERE "userId"=$1 ORDER BY "createdAt"',[a.id]);
  expect(events.rows.map(r=>r.granted)).toEqual([true,false]);expect(events.rows.every(r=>r.source==='settings')).toBe(true);
  await expect(f.db.query('UPDATE "ConsentEvent" SET granted=true WHERE "userId"=$1',[a.id])).rejects.toThrow();
  expect((await (await call('reader/preferences','GET',undefined,b)).json()).topics).toEqual([]);
});
it('exports only caller data, verifies password, limits downloads and audits',async()=>{
  await call('reader/saved/demo-bulletin-01','PUT',{});
  expect((await call('reader/export','POST',{password:'wrong'})).status).toBe(401);
  const res=await call('reader/export','POST',{password});
  expect(res.status).toBe(201);expect(res.headers.get('cache-control')).toBe('no-store');expect(res.headers.get('content-disposition')).toContain('attachment');
  const text=await res.text();expect(text).toContain(a.email);for(const secret of [b.email,b.id,a.id,password,'passwordHash','csrfToken','digest'])expect(text).not.toContain(secret);
  expect((await call('reader/export','POST',{password})).status).toBe(201);
  expect((await call('reader/export','POST',{password})).status).toBe(429);
  expect((await f.db.query("SELECT * FROM audit_event WHERE actor=$1 AND action='reader_exported'",[a.id])).rowCount).toBe(2);
});
it('deletes Reader data atomically, invalidates sessions and allows email registration again',async()=>{
  await call('reader/saved/demo-bulletin-01','PUT',{});await call('reader/follows/company/demo-field-studio','PUT',{});
  await call('reader/preferences','PATCH',{topics:[],alertFrequency:'daily',newsletterOptIn:true});
  expect((await call('reader/delete','POST',{password,confirmation:'wrong'})).status).toBe(400);
  expect((await call('reader/delete','POST',{password:'wrong',confirmation:'DELETE MY ACCOUNT'})).status).toBe(401);
  expect((await call('reader/delete','POST',{password,confirmation:'DELETE MY ACCOUNT'})).status).toBe(204);
  expect((await call('reader/profile')).status).toBe(401);
  const tables=(await f.db.query("SELECT tablename FROM pg_tables WHERE schemaname='public'")).rows;
  for(const {tablename} of tables){
    const identifier='"'+tablename.replaceAll('"','""')+'"';
    expect((await f.db.query('SELECT count(*) FROM '+identifier+' t WHERE row_to_json(t)::text LIKE $1 OR row_to_json(t)::text LIKE $2',['%'+a.email+'%','%'+a.name+'%'])).rows[0].count).toBe('0');
  }
  const event=(await f.db.query("SELECT * FROM audit_event WHERE actor=$1 AND action='reader_deleted'",[a.id])).rows[0];
  expect(event.oldValues).toBeNull();expect(event.newValues).toBeNull();
  expect((await call('auth/register','POST',{email:a.email,name:'New Reader',password},null)).status).toBe(202);
});
it('anonymises the identity when an audit foreign key requires a tombstone',async()=>{
  await f.db.query('ALTER TABLE audit_event ADD CONSTRAINT reader_test_audit_actor FOREIGN KEY(actor) REFERENCES auth_user(id) NOT VALID');
  try{
    await call('reader/saved/demo-bulletin-01','PUT',{});
    expect((await call('reader/delete','POST',{password,confirmation:'DELETE MY ACCOUNT'})).status).toBe(204);
    const row=(await f.db.query('SELECT name,email,status FROM auth_user WHERE id=$1',[a.id])).rows[0];
    expect(row.name).toBe('');expect(row.email).not.toBe(a.email);expect(row.status).toBe('suspended');
    expect((await f.db.query('SELECT * FROM "Bookmark" WHERE "userId"=$1',[a.id])).rowCount).toBe(0);
    expect((await call('reader/profile')).status).toBe(401);
    expect((await call('auth/register','POST',{email:a.email,name:'New identity',password},null)).status).toBe(202);
  }finally{await f.db.query('ALTER TABLE audit_event DROP CONSTRAINT reader_test_audit_actor');}
});
it('refuses staff and member deletion and blocks suspended or unverified accounts',async()=>{
  await f.db.query('INSERT INTO staff_assignment("userId",role) VALUES($1,\'editor\')',[a.id]);
  expect((await call('reader/delete','POST',{password,confirmation:'DELETE MY ACCOUNT'})).status).toBe(403);
  await f.db.query('DELETE FROM staff_assignment WHERE "userId"=$1',[a.id]);
  const org=(await f.db.query('SELECT id FROM organisation LIMIT 1')).rows[0].id;
  await f.db.query('INSERT INTO organisation_membership("organisationId","userId",role) VALUES($1,$2,\'client_owner\')',[org,a.id]);
  expect((await call('reader/delete','POST',{password,confirmation:'DELETE MY ACCOUNT'})).status).toBe(403);
  for(const patch of ["status='suspended'","status='active',\"emailVerifiedAt\"=null"]){
    await f.db.query('UPDATE auth_user SET '+patch+' WHERE id=$1',[b.id]);expect((await call('reader/profile','GET',undefined,b)).status).toBe(401);
  }
});
it('lists only own sessions and revokes another session; generic auth responses persist',async()=>{
  const other=await call('auth/login','POST',{email:a.email,password},null);
  expect(other.status).toBe(200);
  const sessions=await (await call('auth/sessions')).json();expect(sessions).toHaveLength(2);
  sessions.forEach(s=>expect(Object.keys(s).sort()).toEqual(['createdAt','expiresAt','id']));
  expect((await call('reader/sessions/revoke-others','POST',{})).status).toBe(204);
  const own=await (await call('auth/sessions')).json();expect(own).toHaveLength(1);
  for(const email of [a.email,randomUUID()+'@example.invalid']){
    expect((await call('auth/password-reset/request','POST',{email},null)).status).toBe(202);
    expect((await call('auth/login','POST',{email,password:'bad'},null)).status).toBe(401);
    expect((await call('auth/register','POST',{email,name:'Test',password},null)).status).toBe(202);
  }
});
it('paginates the deduplicated followed feed and saved records with stable boundaries',async()=>{
  await call('reader/follows/company/demo-field-studio','PUT',{});
  await call('reader/follows/industry/technology','PUT',{});
  const first=await (await call('reader/feed')).json();
  expect(first.items).toHaveLength(12);expect(first.next).toBeTruthy();
  const second=await (await call('reader/feed?page='+first.next)).json();
  expect(second.items).toHaveLength(6);
  const slugs=[...first.items,...second.items].map(r=>r.slug);expect(new Set(slugs).size).toBe(18);
  const previous=await (await call('reader/feed?page='+second.previous)).json();expect(previous.items).toEqual(first.items);
  await f.db.query('INSERT INTO "Bookmark"("userId","releaseId") SELECT $1,id FROM "Release" WHERE status=\'Published\'',[a.id]);
  const saved=await (await call('reader/saved')).json();expect(saved.items).toHaveLength(20);
  const more=await (await call('reader/saved?page='+saved.next)).json();expect(more.items).toHaveLength(16);
  expect(new Set([...saved.items,...more.items].map(r=>r.slug)).size).toBe(36);
});
it('enforces the per-user write quota independently of other users',async()=>{
  const results=[];
  for(let n=0;n<61;n++)results.push((await call('reader/profile','PATCH',{name:a.name,region:null})).status);
  expect(results.slice(0,60).every(r=>r===200)).toBe(true);expect(results[60]).toBe(429);
  expect((await call('reader/profile','PATCH',{name:b.name,region:null},b)).status).toBe(200);
});
