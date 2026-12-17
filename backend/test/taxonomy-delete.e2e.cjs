const {randomUUID,randomBytes}=require('node:crypto');
const {readFileSync,readdirSync}=require('node:fs');
const {join}=require('node:path');
const {fixture}=require('./public-fixture.cjs');
const origin='http://localhost:32179';
const kinds=['industry','region','city','topic','tag'];
const models={industry:['ReleaseIndustry','industryId','industries'],region:['ReleaseRegion','regionId','region'],city:['ReleaseCity','cityId','city'],topic:['ReleaseTopic','topicId','topics'],tag:['ReleaseTag','tagId','tags']};
let f,owner,admin,regionId,organisationId,ownerId;
async function call(path,method='GET',body,actor=admin,includeCsrf=true){
  return fetch(owner.base+path,{method,headers:{origin,'content-type':'application/json',...(actor?{cookie:actor.cookie,...(includeCsrf?{'x-csrf-token':actor.csrf}:{})}:{})},body:body===undefined?undefined:JSON.stringify(body)});
}
async function signIn(email,password){const response=await call('/auth/login','POST',{email,password},null);expect(response.status).toBe(200);return {cookie:response.headers.get('set-cookie').split(';')[0],csrf:(await response.json()).csrfToken};}
async function category(kind,extra={}){const slug='delete-'+randomUUID();const response=await call('/admin/taxonomy','POST',{kind,name:'Deletion fixture '+kind,slug,...(kind==='city'?{regionId}:{}),...extra});expect(response.status).toBe(200);return response.json();}
const remove=(kind,id,actor=admin,csrf=true)=>call('/admin/taxonomy/'+kind+'/'+id,'DELETE',{},actor,csrf);
async function draft(){return (await f.db.query('INSERT INTO "Release"(title,slug,"organisationId","updatedAt") VALUES($1,$2,$3,now()) RETURNING id',['Deletion guard fixture','delete-guard-'+randomUUID(),organisationId])).rows[0].id;}
beforeAll(async()=>{
  f=await fixture(origin);owner=await f.passwordOnlyOwner();admin=await signIn(owner.email,owner.password);
  ownerId=(await f.db.query('SELECT id FROM auth_user WHERE email=$1',[owner.email])).rows[0].id;
  regionId=(await f.db.query('SELECT id FROM "Region" WHERE country=\'NZ\' LIMIT 1')).rows[0].id;
  organisationId=(await f.db.query('SELECT id FROM organisation LIMIT 1')).rows[0].id;
},120000);
afterAll(async()=>{if(f)await f.close();});

it.each(kinds)('deletes an unused %s, records safe audit values and returns 404 on repeat',async kind=>{
  const row=await category(kind);expect((await remove(kind,row.id)).status).toBe(200);
  expect((await remove(kind,row.id)).status).toBe(404);
  const event=(await f.db.query('SELECT "oldValues" FROM audit_event WHERE object=$1 AND action=\'taxonomy_deleted\'',[row.id])).rows[0];
  expect(event.oldValues).toEqual({kind,name:row.name,slug:row.slug});
});
it.each(kinds)('protects a %s referenced by a current release',async kind=>{
  const row=await category(kind),releaseId=await draft(),[table,column]=models[kind];
  await f.db.query('INSERT INTO "'+table+'"("releaseId","organisationId","'+column+'") VALUES($1,$2,$3)',[releaseId,organisationId,row.id]);
  const response=await remove(kind,row.id);expect(response.status).toBe(409);expect((await response.json()).code).toBe('category_in_use');
});
it.each(kinds)('protects a %s referenced only by a saved release version',async kind=>{
  const row=await category(kind),releaseId=await draft(),key=models[kind][2];
  const snapshot={taxonomy:{[key]:['region','city'].includes(kind)?row.id:[row.id]}};
  await f.db.query('INSERT INTO "ReleaseVersion"(number,snapshot,"organisationId","releaseId","submittedById") VALUES(1,$1,$2,$3,$4)',[snapshot,organisationId,releaseId,ownerId]);
  expect((await remove(kind,row.id)).status).toBe(409);
});
it('protects a region with a city, then permits city and region cleanup',async()=>{
  const region=await category('region'),city=await category('city',{regionId:region.id});
  expect((await remove('region',region.id)).status).toBe(409);
  expect((await remove('city',city.id)).status).toBe(200);expect((await remove('region',region.id)).status).toBe(200);
});
it.each(['industry','region','city'])('protects a followed %s',async kind=>{
  const row=await category(kind);
  await f.db.query('INSERT INTO "Follow"("userId","targetType","targetId") VALUES($1,$2,$3)',[ownerId,kind==='industry'?'industry':'location',row.id]);
  expect((await remove(kind,row.id)).status).toBe(409);
});
it.each(['industry','region'])('protects a %s selected in an organisation profile',async kind=>{
  const row=await category(kind),column=kind==='industry'?'industrySlug':'regionSlug';
  await f.db.query('UPDATE organisation SET "'+column+'"=$1 WHERE id=$2',[row.slug,organisationId]);
  expect((await remove(kind,row.id)).status).toBe(409);
  await f.db.query('UPDATE organisation SET "'+column+'"=NULL WHERE id=$1',[organisationId]);
  expect((await remove(kind,row.id)).status).toBe(200);
});
it('requires authentication, administrator permission, CSRF and a valid kind',async()=>{
  const row=await category('tag');
  expect((await remove('tag',row.id,null)).status).toBe(401);expect((await remove('tag',row.id,admin,false)).status).toBe(403);
  expect((await remove('unsupported',row.id)).status).toBe(400);
  const editorId=(await f.db.query('INSERT INTO auth_user(id,email,name,"emailVerifiedAt") VALUES($1,$2,$3,now()) RETURNING id',[randomUUID(),randomUUID()+'@example.invalid','Restricted editor'])).rows[0].id;
  const {hash}=await import('argon2'),password=randomBytes(24).toString('base64url');
  await f.db.query('INSERT INTO credential("userId","passwordHash") VALUES($1,$2)',[editorId,await hash(password)]);
  await f.db.query('INSERT INTO staff_assignment("userId",role) VALUES($1,\'editor\')',[editorId]);
  const editor=await signIn((await f.db.query('SELECT email FROM auth_user WHERE id=$1',[editorId])).rows[0].email,password);
  expect((await remove('tag',row.id,editor)).status).toBe(403);
  expect((await call('/admin/taxonomy','PATCH',{kind:'tag',action:'down',id:row.id},editor)).status).toBe(403);
});
it('serialises following and deleting so no orphan follow can be created',async()=>{
  const email=randomUUID()+'@example.invalid',password=randomBytes(24).toString('base64url');
  expect((await call('/auth/register','POST',{email,password,name:'Follow race fixture'},null)).status).toBe(202);
  const mail=readdirSync(f.dir).map(file=>JSON.parse(readFileSync(join(f.dir,file),'utf8'))).find(item=>item.to===email&&item.purpose==='verify_email');
  expect((await call('/auth/verify-email','POST',{token:new URL(mail.url).hash.slice(1)},null)).status).toBe(204);
  const reader=await signIn(email,password),row=await category('industry');
  const [follow,deleted]=await Promise.all([call('/reader/follows/industry/'+row.slug,'PUT',{},reader),remove('industry',row.id)]);
  expect([follow.status,deleted.status]).toEqual(follow.status===204?[204,409]:[404,200]);
  const records=await f.db.query('SELECT 1 FROM "Follow" f LEFT JOIN "Industry" i ON i.id=f."targetId" WHERE f."targetId"=$1 AND i.id IS NULL',[row.id]);
  expect(records.rowCount).toBe(0);
});

it('reorders, hides and merges into an active term without rewriting version history',async()=>{
  const source=await category('industry',{seoTitle:'Seasonal news',sortOrder:44}),target=await category('industry',{sortOrder:50});
  const patch=(action,extra={})=>call('/admin/taxonomy','PATCH',{kind:'industry',id:source.id,action,...extra});
  expect((await patch('up')).status).toBe(200);
  const release=await draft();
  await f.db.query('INSERT INTO "ReleaseIndustry" ("releaseId","organisationId","industryId") VALUES($1,$2,$3)',[release,organisationId,source.id]);
  const snapshot={taxonomy:{industries:[source.id]}};
  await f.db.query('INSERT INTO "ReleaseVersion"(number,snapshot,"organisationId","releaseId","submittedById") VALUES(1,$1,$2,$3,$4)',[snapshot,organisationId,release,ownerId]);
  expect((await patch('merge',{target:source.id})).status).toBe(409);
  expect((await patch('merge',{target:target.id})).status).toBe(200);
  expect((await f.db.query('SELECT snapshot FROM "ReleaseVersion" WHERE "releaseId"=$1',[release])).rows[0].snapshot).toEqual(snapshot);
  expect((await f.db.query('SELECT "industryId" FROM "ReleaseIndustry" WHERE "releaseId"=$1',[release])).rows[0].industryId).toBe(target.id);
  expect((await (await call('/public/terms/industries/'+source.slug)).json()).redirect).toBe('industries/'+target.slug);
  expect((await call('/admin/taxonomy','POST',{id:target.id,name:target.name,slug:target.slug,kind:'industry',active:false})).status).toBe(200);
  expect((await (await call('/public/industries')).json()).some(t=>t.slug===target.slug)).toBe(false);
});
