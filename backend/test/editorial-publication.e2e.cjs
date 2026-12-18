const {fixture}=require('./public-fixture.cjs');
const {beforeEach}=require('@jest/globals');
const {randomUUID,randomBytes}=require('node:crypto');
const fs=require('node:fs'),path=require('node:path');
const {spawn}=require('node:child_process'),{once}=require('node:events');
const {setTimeout:delay}=require('node:timers/promises');
const origin='http://localhost:32179',password=randomBytes(24).toString('base64url');
let f,base,admin,editor,other,owner,org;
async function call(route,method='GET',body,actor=admin){return fetch(base+'/'+route,{method,headers:{Origin:origin,'Content-Type':'application/json',...(actor?{Cookie:actor.cookie,'X-CSRF-Token':actor.csrf}:{})},body:body===undefined?undefined:JSON.stringify(body)});}
async function json(route,method='GET',body,actor=admin,status=200){const r=await call(route,method,body,actor);const text=await r.text();expect({status:r.status,text:r.status===status?'':text}).toEqual({status,text:''});return text?JSON.parse(text):undefined;}
async function user(role){
  const email=randomUUID()+'@example.invalid';
  await json('auth/register','POST',{name:role??'Owner',email,password},null,202);
  const mail=fs.readdirSync(f.dir).map(n=>JSON.parse(fs.readFileSync(path.join(f.dir,n),'utf8'))).find(m=>m.to===email&&m.purpose==='verify_email');
  await json('auth/verify-email','POST',{token:new URL(mail.url).hash.slice(1)},null,204);
  const id=(await f.db.query('SELECT id FROM auth_user WHERE email=$1',[email])).rows[0].id;
  if(role)await f.db.query('INSERT INTO staff_assignment("userId",role) VALUES($1,$2)',[id,role]);
  const login=await call('auth/login','POST',{email,password},null),data=await login.json();
  const a={id,cookie:login.headers.get('set-cookie').split(';')[0],csrf:data.csrfToken};
  if(role){const {URI}=await import('otpauth');const begin=await json('auth/mfa/enrol/begin','POST',{},a);const otp=URI.parse(begin.otpauthUri);
    const confirmed=await json('auth/mfa/enrol/confirm','POST',{code:otp.generate()},a);
    const verified=await call('auth/mfa/verify','POST',{backupCode:confirmed.backupCodes[0]},a);expect(verified.status).toBe(200);a.cookie=verified.headers.get('set-cookie').split(';')[0];a.csrf=(await verified.json()).csrfToken;}
  return a;
}
async function release(){
  const id=randomUUID(),slug='review-'+id;
  const industry=(await f.db.query('SELECT id,name FROM "Industry" ORDER BY name LIMIT 1')).rows[0];
  const snapshot={content:{title:'Review '+id,summary:'A submitted summary',body:'Approved body '.repeat(30),byline:'Fixture'},taxonomy:{industries:[industry.id]},media:{images:[],videoUrl:null},seo:{title:'Approved SEO'}};
  await f.db.query(`INSERT INTO "Release"(id,title,slug,status,"organisationId","firstSubmittedAt","updatedAt") VALUES($1,$2,$3,'Submitted',$4,now(),now())`,[id,snapshot.content.title,slug,org]);
  const v=(await f.db.query(`INSERT INTO "ReleaseVersion"(number,snapshot,"organisationId","releaseId","submittedById") VALUES(1,$1,$2,$3,$4) RETURNING id`,[snapshot,org,id,owner.id])).rows[0].id;
  return {id,slug,v,industry:industry.name};
}
const detail=r=>json('admin/releases/'+r.id);
async function assign(r,actor=editor){const d=await json('admin/releases/'+r.id,'GET',undefined,actor);await json('admin/releases/'+r.id+'/assign','POST',{revision:d.revision,assigneeId:actor.id},actor);}
async function decide(r,action,actor=editor){const d=await json('admin/releases/'+r.id,'GET',undefined,actor);return json('admin/releases/'+r.id+'/decide','POST',{revision:d.revision,versionId:d.versions[0].id,action,comment:'Checked with the required editorial evidence.',checklist:{accuracy:true,rights:true,safety:true,classification:true}},actor);}
async function approve(r){await assign(r);await decide(r,'approve');}
beforeAll(async()=>{f=await fixture(origin);base=f.base;admin=await user('administrator');editor=await user('editor');other=await user('editor');owner=await user();await json('client/start','POST',{name:'Review organisation',acceptTerms:true},owner,201);org=(await f.db.query('SELECT id FROM organisation WHERE "createdBy"=$1',[owner.id])).rows[0].id;await f.db.query(`UPDATE organisation SET "verificationStatus"='verified',"newsroomActive"=true WHERE id=$1`,[org]);},90000);
afterAll(async()=>{if(f){f.check();await f.close();}});
beforeEach(async()=>{base=await f.api(true);});
it('keeps assignment private, enforces exact version/revision, preserves immutable history and terminal rejection',async()=>{
  const r=await release();await assign(r);
  expect((await call('admin/releases/'+r.id,'GET',undefined,other)).status).toBe(404);
  expect((await call('admin/releases/'+r.id,'GET',undefined,owner)).status).toBe(403);
  const d=await detail(r),before=(await f.db.query('SELECT count(*)::int n FROM "ReviewRecord" WHERE "releaseId"=$1',[r.id])).rows[0].n;
  expect(d.versions[0].classification.industries).toEqual([r.industry]);
  for(const payload of [{revision:d.revision-1,versionId:r.v,action:'approve'},{revision:d.revision,versionId:randomUUID(),action:'reject'}])expect((await call('admin/releases/'+r.id+'/decide','POST',{...payload,comment:'A valid explanation for review.'},editor)).status).toBe(409);
  expect((await f.db.query('SELECT count(*)::int n FROM "ReviewRecord" WHERE "releaseId"=$1',[r.id])).rows[0].n).toBe(before);
  await decide(r,'changes');const client=await json('client/releases/'+r.id,'GET',undefined,owner);expect(client.reviews[0].decision).toBe('changes');expect(JSON.stringify(client.reviews)).not.toContain('assigned');
  await json('client/releases/'+r.id+'/respond','POST',{comment:'I have addressed the required changes.'},owner);
  const original=(await f.db.query('SELECT snapshot FROM "ReleaseVersion" WHERE id=$1',[r.v])).rows[0].snapshot;
  await expect(f.db.query(`UPDATE "ReviewRecord" SET comment='tampered' WHERE "releaseId"=$1`,[r.id])).rejects.toThrow('immutable');
  // New submitted version is a fixture; resubmission through the real editor is covered by the browser suite.
  await f.db.query(`INSERT INTO "ReleaseVersion"(number,snapshot,"organisationId","releaseId","submittedById") VALUES(2,$1,$2,$3,$4)`,[{content:{title:'Revised',body:'Revised body'},media:{images:[]}},org,r.id,owner.id]);
  await f.db.query(`UPDATE "Release" SET status='Resubmitted',revision=revision+1 WHERE id=$1`,[r.id]);
  await assign(r);await decide(r,'reject');expect((await detail(r)).status).toBe('Rejected');
  expect((await f.db.query('SELECT snapshot FROM "ReleaseVersion" WHERE id=$1',[r.v])).rows[0].snapshot).toEqual(original);
  expect((await call('admin/releases/'+r.id+'/assign','POST',{revision:(await detail(r)).revision,assigneeId:editor.id})).status).toBe(409);
});
it('publishes once under a real race, records a receipt, withdraws every public surface and preserves private reports',async()=>{
  const r=await release();await approve(r);const d=await detail(r);
  const results=await Promise.all([call('admin/releases/'+r.id+'/publish','POST',{revision:d.revision}),call('admin/releases/'+r.id+'/publish','POST',{revision:d.revision})]);expect(results.map(r=>r.status).sort()).toEqual([200,409]);
  expect((await call('public/releases/'+r.slug,'GET',undefined,null)).status).toBe(200);
  expect((await detail(r)).featured).toBe(false);
  for(const featured of [true,false]){
    await json('admin/releases/'+r.id+'/feature','PATCH',{featured,reason:'Verify featured curation state in the staff detail response.'});
    expect((await detail(r)).featured).toBe(featured);
  }
  const report=await json('client/releases/'+r.id+'/report','GET',undefined,owner);expect(report.receipt.status).toBe('Published');expect(report.receipt.url).toContain(r.slug);
  const foreign=await user();expect((await call('client/releases/'+r.id+'/report','GET',undefined,foreign)).status).toBe(404);
  await json('admin/releases/'+r.id+'/withdraw','POST',{revision:(await detail(r)).revision,reason:'Withdrawn after an editorial correction request.'});
  expect((await call('public/releases/'+r.slug,'GET',undefined,null)).status).toBe(404);expect(JSON.stringify(await json('public/releases?q='+r.slug,'GET',undefined,null))).not.toContain('"slug":"'+r.slug+'"');
  expect((await json('client/releases/'+r.id+'/report','GET',undefined,owner)).receipt.status).toBe('Withdrawn');
  expect((await f.db.query(`SELECT count(*)::int n FROM audit_event WHERE action='release_published' AND object=$1`,[r.id])).rows[0].n).toBe(1);
  expect((await f.db.query(`SELECT count(*)::int n FROM "Notification" WHERE "releaseId"=$1 AND event='release_published'`,[r.id])).rows[0].n).toBe(1);
});
it('cancels and revokes approval without letting old jobs publish, and escalates to administrator',async()=>{
  const r=await release();await approve(r);let d=await detail(r);
  const at=new Date(Date.now()+3600000).toISOString().replace('.000Z','+00:00').replace(/\.\d{3}Z$/,'+00:00');
  const j=await json('admin/releases/'+r.id+'/schedule','POST',{revision:d.revision,at,timezone:'UTC'});
  d=await detail(r);await json('admin/releases/'+r.id+'/cancel','POST',{revision:d.revision});expect((await f.db.query('SELECT state FROM "PublishJob" WHERE id=$1',[j.jobId])).rows[0].state).toBe('cancelled');
  expect((await f.db.query(`SELECT "oldValues" FROM audit_event WHERE action='release_schedule_cancelled' AND object=$1`,[r.id])).rows[0].oldValues).toMatchObject({scheduledAt:j.scheduledAt,timezone:'UTC'});
  d=await detail(r);await json('admin/releases/'+r.id+'/schedule','POST',{revision:d.revision,at,timezone:'UTC'});await decide(r,'reopen',admin);expect((await detail(r)).approvedVersionId).toBeNull();
  await assign(r);await decide(r,'escalate');expect((await call('admin/releases/'+r.id,'GET',undefined,editor)).status).toBe(404);expect((await detail(r)).assignee).toBeNull();
  await decide(r,'approve',admin);expect((await f.db.query('SELECT "reviewEscalated" FROM "Release" WHERE id=$1',[r.id])).rows[0].reviewEscalated).toBe(false);
});
it('runs two real Redis workers, recovers persisted jobs after restart, and rejects post-approval edits',async()=>{
  const r=await release();await approve(r);const d=await detail(r);
  const at=new Date(Date.now()+12000).toISOString().replace(/\.\d{3}Z$/,'+00:00');
  const scheduled=await json('admin/releases/'+r.id+'/schedule','POST',{revision:d.revision,at,timezone:'UTC'});
  const bad=await release();await approve(bad);const b=await detail(bad);
  await json('admin/releases/'+bad.id+'/schedule','POST',{revision:b.revision,at,timezone:'UTC'});
  await f.db.query('UPDATE "Release" SET revision=revision+1 WHERE id=$1',[bad.id]);
  const c=f.db.connectionParameters,url=new URL('postgresql://127.0.0.1:'+c.port+'/'+c.database);url.username=c.user;url.password=c.password;
  const workers=[];let output='';
  const spawnWorker=()=>{const w=spawn(process.execPath,['dist/publishing/worker.js'],{env:{...process.env,NODE_ENV:'test',DATABASE_URL:url.href,REDIS_URL:'redis://127.0.0.1:56379',FRONTEND_URL:origin,PORT:'3100',AUTH_SECRET:randomBytes(48).toString('base64url'),MFA_ENCRYPTION_KEY:randomBytes(32).toString('base64url'),MAIL_TRANSPORT:'local-outbox',TEST_OUTBOX_DIRECTORY:f.dir,TEST_UPLOAD_DIRECTORY:f.uploads,COOKIE_SECURE:'false',SHOW_DEMO_CONTENT:'true'},stdio:'pipe',windowsHide:true});workers.push(w);for(const stream of [w.stdout,w.stderr])stream.on('data',b=>{output+=b.toString();});return w;};
  const {Queue}=await import('bullmq'),{createHash}=require('node:crypto');const q=new Queue('publication',{connection:{host:'127.0.0.1',port:56379},prefix:'tpr-'+createHash('sha256').update('/'+c.database).digest('hex').slice(0,16)});
  try{const first=spawnWorker();for(let n=0;n<100&&!await q.getJob(scheduled.jobId);n++)await delay(50);expect(await q.getJob(scheduled.jobId)).toBeDefined();const stopped=once(first,'close');first.kill();await stopped;
    spawnWorker();spawnWorker();
    for(let n=0;n<150;n++){if((await detail(r)).status==='Published')break;if(workers.slice(1).some(w=>w.exitCode!==null))throw Error(output);await delay(200);}expect((await detail(r)).status).toBe('Published');expect((await detail(bad)).status).toBe('InReview');expect((await f.db.query('SELECT state FROM "PublishJob" WHERE "releaseId"=$1',[bad.id])).rows[0].state).toBe('invalidated');expect((await f.db.query(`SELECT count(*)::int n FROM audit_event WHERE action='release_published' AND object=$1`,[r.id])).rows[0].n).toBe(1);
  }finally{for(const w of workers){if(w.exitCode===null&&w.signalCode===null){const closed=once(w,'close');w.kill();await closed;}}await q.obliterate({force:true});await q.close();}
},60000);
it('scopes dashboard counts and attention items to the same authorised review queue',async()=>{
  for(const actor of [admin,editor]){
    const dashboard=await json('admin/dashboard','GET',undefined,actor),queue=await json('admin/releases','GET',undefined,actor);
    expect(dashboard.total).toBe(queue.total);
    expect(Object.values(dashboard.counts).reduce((sum,count)=>sum+count,0)).toBe(dashboard.total);
    expect(dashboard.counts.Draft).toBeUndefined();
    for(const item of dashboard.attention){
      expect(['Submitted','Resubmitted','InReview']).toContain(item.status);
      expect((await call('admin/releases/'+item.id,'GET',undefined,actor)).status).toBe(200);
    }
  }
  expect((await call('admin/dashboard','GET',undefined,null)).status).toBe(401);
  expect((await call('admin/dashboard','GET',undefined,owner)).status).toBe(403);
});
it('keeps Reader aggregates private, audits targeted access and refuses editor admin actions',async()=>{
  const agg=await json('admin/readers');expect(Object.keys(agg).sort()).toEqual(['follows','newsletter','saves','suspended','total','verified']);
  for(const route of ['admin/readers','admin/taxonomy','admin/staff','admin/audit'])expect((await call(route,'GET',undefined,editor)).status).toBe(403);
  const email=(await f.db.query('SELECT email FROM auth_user WHERE id=$1',[owner.id])).rows[0].email;
  expect((await call('admin/readers/lookup','POST',{email,reason:'short'})).status).toBe(400);
  const account=await json('admin/readers/export','POST',{email,reason:'Support case confirms the account identity.'});expect(JSON.stringify(account)).not.toMatch(/bookmark|passwordHash|digest|encryptedSecret/);
  expect((await f.db.query(`SELECT count(*)::int n FROM audit_event WHERE action='reader_operational_export' AND object=$1`,[owner.id])).rows[0].n).toBe(1);
  await json('admin/guidelines','PATCH',{revision:0,body:'Review factual content and rights before submitting a press release.'});expect((await json('public/guidelines','GET',undefined,null)).revision).toBe(1);
  expect((await call('admin/guidelines','PATCH',{revision:0,body:'A stale editor must not overwrite this guidance.'})).status).toBe(409);
});
it('rolls publication back when its audit fails, then retries without duplicate receipt or notification intent',async()=>{
  const r=await release();await approve(r);const d=await detail(r);
  await f.db.query(`CREATE FUNCTION block_publication_audit() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN IF NEW.action='release_published' THEN RAISE EXCEPTION 'fixture audit outage'; END IF; RETURN NEW; END $$`);
  await f.db.query(`CREATE TRIGGER block_publication_audit BEFORE INSERT ON audit_event FOR EACH ROW EXECUTE FUNCTION block_publication_audit()`);
  try{expect((await call('admin/releases/'+r.id+'/publish','POST',{revision:d.revision})).status).toBe(500);expect((await detail(r)).status).toBe('Scheduled');expect((await f.db.query('SELECT count(*)::int n FROM "OwnedReceipt" WHERE "releaseId"=$1',[r.id])).rows[0].n).toBe(0);expect((await f.db.query(`SELECT count(*)::int n FROM "Notification" WHERE "releaseId"=$1 AND event='release_published'`,[r.id])).rows[0].n).toBe(0);
  }finally{await f.db.query('DROP TRIGGER block_publication_audit ON audit_event');await f.db.query('DROP FUNCTION block_publication_audit()');}
  await json('admin/releases/'+r.id+'/publish','POST',{revision:(await detail(r)).revision});expect((await detail(r)).status).toBe('Published');expect((await f.db.query('SELECT count(*)::int n FROM "OwnedReceipt" WHERE "releaseId"=$1',[r.id])).rows[0].n).toBe(1);
});
it('serialises a client recall against assignment and blocks self-review',async()=>{
  const r=await release();const requests=await Promise.all([call('admin/releases/'+r.id+'/assign','POST',{revision:0,assigneeId:editor.id},editor),call('client/releases/'+r.id+'/recall','POST',{revision:0},owner)]);
  const final=(await f.db.query('SELECT status::text AS status FROM "Release" WHERE id=$1',[r.id])).rows[0].status;
  expect(['Draft','In Review']).toContain(final);
  expect(requests.map(r=>r.status)).toEqual(final==='Draft'?[404,201]:[200,409]);
  await f.db.query(`INSERT INTO organisation_membership("organisationId","userId",role) VALUES($1,$2,'client_contributor')`,[org,other.id]);
  try{expect((await call('admin/releases/'+r.id,'GET',undefined,other)).status).toBe(403);}finally{await f.db.query('DELETE FROM organisation_membership WHERE "organisationId"=$1 AND "userId"=$2',[org,other.id]);}
});

it('protects homepage curation and gives editors no account overview',async()=>{
  expect((await call('admin/curation','GET',undefined,editor)).status).toBe(403);
  expect((await json('admin/dashboard','GET',undefined,editor)).overview).toBeNull();
  const sections=['recent','featured'];
  await json('admin/curation','PATCH',{sections});
  expect((await json('public/home')).sections).toEqual(sections);
});

it('limits account session projection and guards organisation and directory access',async()=>{
  const email=(await f.db.query('SELECT email FROM auth_user WHERE id=$1',[owner.id])).rows[0].email;
  const {user}=await json('admin/readers/lookup','POST',{email,reason:'Account support request'});
  expect(user.sessions.length).toBeGreaterThan(0);
  expect(Object.keys(user.sessions[0]).sort()).toEqual(['createdAt','expiresAt']);
  expect((await call('admin/organisations','GET',undefined,editor)).status).toBe(403);
  expect((await call('admin/readers/directory','POST',{reason:'Investigate report',q:'',role:'reader',page:1},owner)).status).toBe(403);
  expect((await call('admin/readers/'+owner.id+'/resend','POST',{reason:'Check mail delivery'},editor)).status).toBe(403);
});

it('isolates drafts and rejects stale, unauthorised and malformed publication',async()=>{
  const path='admin/pages/why-us',value={title:'Regional coverage',intro:'',body:'News in New Zealand',groups:[]};
  const d={publish:false,revision:0,published:0,value};
  expect((await call(path,'PATCH',d,editor)).status).toBe(403);
  expect((await call('admin/pages/settings','PATCH',d,owner)).status).toBe(403);
  expect((await call('admin/pages/settings','PATCH',d)).status).toBe(400);
  const draft=await json(path,'PATCH',d);
  expect((await json('public/pages/why-us')).value).toBeNull();
  expect((await call(path,'PATCH',d)).status).toBe(409);
  const live=await json(path,'PATCH',{...d,publish:true,revision:draft.revision});
  expect(live.history[0].value).toEqual(value);
  expect((await json('public/pages/why-us')).value).toEqual(value);
  expect((await call('public/pages/draft-why-us')).status).toBe(400);
});
it("restores built-in pages as new revisions without overwriting separate drafts",async()=>{
  const path="admin/pages/why-us",before=await json(path);
  const value={title:"Aotearoa",intro:"",body:"Company news and events",groups:[]};
  const live=await json(path,"PATCH",{revision:before.revision,published:before.published,publish:true,value});
  expect(live.canRestoreOriginal).toBe(true);
  const restore={revision:live.revision,published:live.published,publish:true,restoreOriginal:true};
  for(const actor of [editor,owner])expect((await call(path,"PATCH",restore,actor)).status).toBe(403);
  for(const page of ["guidelines","terms","privacy","pricing","settings"])
    expect((await call("admin/pages/"+page,"PATCH",restore)).status).toBe(403);
  expect((await call(path,"PATCH",{...restore,publish:false})).status).toBe(400);
  expect((await call(path,"PATCH",{...restore,published:0})).status).toBe(409);
  const restored=await json(path,"PATCH",restore);
  expect(restored).toMatchObject({usingOriginal:true,canRestoreOriginal:false,value:null,published:live.published+1,revision:live.revision+1});
  expect(restored.history[1]).toEqual(live.history[0]);
  expect((await json("public/pages/why-us")).value).toBeNull();
  expect((await call(path,"PATCH",restore)).status).toBe(409);
  const next=await json(path,"PATCH",{revision:restored.revision,published:restored.published,publish:true,value});
  const draft=await json(path,"PATCH",{revision:next.revision,published:next.published,publish:false,value:{...value,body:"Work in progress"}});
  expect(draft.canRestoreOriginal).toBe(false);
  expect((await call(path,"PATCH",{...restore,revision:draft.revision,published:draft.published})).status).toBe(409);
  expect((await json(path)).value.body).toBe("Work in progress");
  expect((await json("public/pages/why-us")).value).toEqual(value);
  const audit=await f.db.query("SELECT actor FROM audit_event WHERE action='content_original_restored'");
  expect(audit.rows).toEqual([{actor:admin.id}]);
});
it('scopes package assignment and applies overrides only to the selected organisation',async()=>{
  const path='admin/packages',plan={name:'Local QA',members:3,storageMb:1,submissions:2,priceCents:null};
  const d={action:'save',plan,active:true,code:'qa-package'};
  expect((await call(path,'PATCH',d,owner)).status).toBe(403);
  const {id}=(await json(path,'PATCH',d)).find(p=>p.code===d.code);
  const assignment={action:'assign',id,organisationId:org,overrides:{members:2}};
  expect((await call(path,'PATCH',assignment,editor)).status).toBe(403);
  expect((await call(path,'PATCH',{...assignment,organisationId:randomUUID()})).status).toBe(404);
  await json(path,'PATCH',assignment);
  const e=await json('client/releases/entitlements','GET',undefined,owner);
  expect(e).toMatchObject({name:plan.name,members:2,limits:{submissions:2},media:{storageBytes:1048576}});
  expect((await call(path,'PATCH',{action:'delete',id})).status).toBe(409);
  expect(await json('public/packages')).toEqual([]);
});

it('projects only subscriber consent, records withdrawal, and redacts audit reasons',async()=>{
  const account=await user();
  const body={reason:'Support case private example',page:1};
  await json('reader/preferences','PATCH',{topics:[],alertFrequency:'off',newsletterOptIn:true},account);
  for(const endpoint of ['subscribers','subscribers/unsubscribe','inbox']){
    expect((await call('admin/'+endpoint,'POST',body,editor)).status).toBe(403);
    expect((await call('admin/'+endpoint,'POST',body,owner)).status).toBe(403);
  }
  const list=await json('admin/subscribers','POST',{...body,export:true});
  const row=list.items.find(i=>i.id===account.id);
  expect(Object.keys(row).sort()).toEqual(['consented','email','id','notice']);
  await json('admin/subscribers/unsubscribe','POST',{id:account.id,reason:body.reason});
  expect((await json('reader/preferences','GET',undefined,account)).newsletterOptIn).toBe(false);
  expect((await json('admin/subscribers','POST',body)).items.some(i=>i.id===account.id)).toBe(false);
  const log=await json('admin/audit?action=newsletter_unsubscribed&actor='+admin.id+'&object='+account.id);
  expect(log.items).toHaveLength(1);
  expect(JSON.stringify(log)).not.toContain(body.reason);
  expect((await call('admin/reports','GET',undefined,editor)).status).toBe(403);
  expect((await call('admin/reports?period=bad')).status).toBe(400);
  const report=await json('admin/reports?period=day');
  expect(report.rows.some(r=>r.kind==='period'&&r.count>0)).toBe(true);
  expect(report.timing.reviews).toBeGreaterThan(0);
});
it('restricts inbox access to explicitly enabled contact-only local mail without copying bodies to audit',async()=>{
  const body={reason:'Support case lookup',page:1};
  expect((await call('admin/inbox','POST',body)).status).toBe(403);
  base=await f.api(true,false,undefined,true);
  const message='Local QA question '+randomUUID();
  await json('contact','POST',{name:'QA',email:'inquirer@example.invalid',message,consent:true},null,204);
  const list=await json('admin/inbox','POST',body);
  expect(list.items).toHaveLength(1);
  const {id}=list.items[0];
  expect(list.items[0]).toMatchObject({body:message,status:'new'});
  expect((await json('admin/inbox','POST',{...body,change:{id,status:'closed'}})).items[0].status).toBe('closed');
  expect((await f.db.query('SELECT count(*)::int n FROM audit_event WHERE "newValues"::text LIKE $1',['%'+message+'%'])).rows[0].n).toBe(0);
});

const {attacks,doc,p,link}=require('./rich-payloads.cjs');
const pageValue={title:"Local guide",intro:"",body:"Useful public copy about our services",groups:[]};
const cms=(value)=>({revision:0,published:0,publish:true,value});
it.each(["story","boilerplate","company","page","faq","taxonomy","guidelines","correction"])("rejects the full hostile corpus through %s writes",async field=>{
  const r=await json("client/releases","POST",{},owner,201);
  const draft="client/releases/"+r.id;
  for(const [name,value] of attacks){
    const requests={
      story:[draft,"PATCH",{revision:r.revision,bodyRich:value},owner],
      boilerplate:[draft,"PATCH",{revision:r.revision,boilerplateRich:value},owner],
      company:["client/boilerplate","PATCH",{text:"Company",rich:value},owner],
      page:["admin/pages/how-it-works","PATCH",cms({...pageValue,bodyRich:value})],
      faq:["admin/pages/faqs","PATCH",cms({...pageValue,groups:[{name:"Tests",questions:[{question:"Why?",answer:"Reply",answerRich:value}]}]})],
      taxonomy:["admin/taxonomy","POST",{kind:"industry",name:"New industry",slug:"new-industry",descriptionRich:value}],
      guidelines:["admin/guidelines","PATCH",{revision:0,body:pageValue.body,rich:value}],
      correction:["admin/articles/"+r.id,"PATCH",{title:"Test correction",revision:r.revision,summary:"",body:"",byline:"",location:"",boilerplate:"",seoTitle:"",seoDescription:"",reason:"Test correction details",publish:false,bodyRich:value}],
    };
    const response=await call(...requests[field]);
    expect({name,status:response.status}).toEqual({name,status:400});
    await response.text();
  }
  expect((await json(draft,"GET",undefined,owner)).revision).toBe(r.revision);
},60000);
it("limits CMS publication to administrators, projects text and rejects stale changes",async()=>{
  const path="admin/pages/why-us",before=await json(path);
  const value={...pageValue,bodyRich:doc(p("Realtime local updates",[link("https://example.org")]))};
  const edit={...cms(value),revision:before.revision,published:before.published};
  for(const actor of [editor,owner])expect((await call(path,"PATCH",edit,actor)).status).toBe(403);
  const live=await json(path,"PATCH",edit);
  expect(live.value.body).toBe("Realtime local updates");
  expect(live.history[0].value.bodyRich).toEqual(value.bodyRich);
  expect((await call(path,"PATCH",edit)).status).toBe(409);
});
it("allows an assigned editor to suggest a unique edit with a change request, never rewrite",async()=>{
  const r=await release();await assign(r);
  const before=await detail(r),path="admin/releases/"+r.id+"/decide";
  const suggestion={quote:before.versions[0].snapshot.content.body.trim(),replacement:"Replacement for consideration."};
  const payload={revision:before.revision,versionId:r.v,action:"changes",comment:"Please consider this clearer wording.",suggestion};
  expect((await call("admin/articles/"+r.id,"PATCH",{},editor)).status).toBe(403);
  expect((await call(path,"POST",payload,other)).status).toBe(404);
  expect((await call(path,"POST",{...payload,suggestion:{...suggestion,quote:"body"}},editor)).status).toBe(409);
  expect((await call(path,"POST",{...payload,action:"comment"},editor)).status).toBe(409);
  await json(path,"POST",payload,editor);
  expect((await json("client/releases/"+r.id,"GET",undefined,owner)).reviews[0].suggestion).toEqual(suggestion);
  expect((await detail(r)).versions).toEqual(before.versions);
});
const {FormData}=globalThis;
const {Blob,Buffer}=require('node:buffer');
const sharp=require('sharp');
async function cmsUpload(actor=admin,fields={},options={}){
  const data=new FormData();
  const input=options.file??await sharp({create:{width:640,height:360,channels:3,background:"navy"}})
    .withExif({IFD0:{Artist:"Private uploader"}}).jpeg().toBuffer();
  data.append("file",new Blob([input],{type:"image/png"}),"private.jpg");
  for(const [key,v] of Object.entries({rights:"true",altText:"Harbour view",caption:"Survey",credit:"Team",...fields}))if(v!==undefined)data.append(key,v);
  return fetch(base+"/admin/media",{method:"POST",headers:{Origin:options.origin??origin,Cookie:actor.cookie,
    "X-CSRF-Token":options.csrf??actor.csrf},body:data});
}
const cmsImage=ref=>({type:"image",attrs:{ref}});
it("protects the CMS library, processed bytes, rights and audit trail",async()=>{
  for(const actor of [editor,owner]){
    expect((await call("admin/media","GET",undefined,actor)).status).toBe(403);
    expect((await cmsUpload(actor)).status).toBe(403);
  }
  expect((await cmsUpload(admin,{}, {csrf:"invalid"})).status).toBe(403);
  expect((await cmsUpload(admin,{}, {origin:"https://example.org"})).status).toBe(403);
  for(const fields of [{rights:"false"},{altText:" "},{caption:"<script>alert(1)</script>"}])
    expect((await cmsUpload(admin,fields)).status).toBe(400);
  expect((await cmsUpload(admin,{credit:undefined,organisationId:org})).status).toBe(404);
  expect((await cmsUpload(admin,{},{file:Buffer.from("<svg/>")})).status).toBe(400);
  const uploaded=await cmsUpload();
  expect(uploaded.status).toBe(201);
  const library=await uploaded.json(),item=library.items[0],path="admin/media/"+item.publicId;
  expect(item.used).toBe(false);
  expect(JSON.stringify(item)).not.toMatch(/uploadedBy|rightsDeclaration|private.jpg/);
  expect(library.usage.storageBytes).toBeGreaterThan(0);
  for(const actor of [editor,owner]){
    expect((await call(path+"/hero","GET",undefined,actor)).status).toBe(403);
    expect((await call(path,"PATCH",{revision:1,altText:"Edited"},actor)).status).toBe(403);
    expect((await call(path,"DELETE",{revision:1},actor)).status).toBe(403);
  }
  for(const variant of ["thumb","hero"]){
    const file=await call(path+"/"+variant);
    expect(file.headers.get("cache-control")).toContain("no-store");
    const meta=await sharp(Buffer.from(await file.arrayBuffer())).metadata();
    expect(meta.format).toBe("webp");
    expect(meta.exif).toBeUndefined();
    expect((await call("public/media/"+item.publicId+"/"+variant,"GET",undefined,null)).status).toBe(404);
  }
  const data=(await f.db.query('SELECT * FROM "CmsAsset" WHERE "publicId"=$1',[item.publicId])).rows[0];
  expect(data.uploadedBy).toBe(admin.id);
  expect(data.rightsDeclaration).toBe(library.rights.wording);
  expect(data.rightsAcceptedAt).toBeTruthy();
  expect(data.sizeBytes).toBe(data.hero.length+data.thumb.length);
  expect((await call(path,"PATCH",{revision:1,altText:" "})).status).toBe(400);
  await json(path,"PATCH",{revision:1,altText:"Edited"});
  expect((await call(path,"DELETE",{revision:1})).status).toBe(409);
  await json(path,"DELETE",{revision:2});
  expect((await call(path+"/hero")).status).toBe(404);
  const events=(await f.db.query("SELECT action FROM audit_event WHERE object=$1 ORDER BY action",[data.id])).rows;
  expect(events.map(e=>e.action)).toEqual(["cms_image_deleted","cms_image_updated","cms_image_uploaded"]);
},40000);
it("scopes live CMS images to the published page, freezes copies and removes conditional access on withdrawal",async()=>{
  const item=(await (await cmsUpload()).json()).items[0],id=item.publicId;
  const publicFile="public/media/"+id+"/hero",privateFile="admin/media/"+id;
  const r=await json("client/releases","POST",{},owner,201);
  expect((await call("client/releases/"+r.id,"PATCH",{revision:r.revision,bodyRich:doc(p("Copy"),cmsImage(id))},owner)).status).toBe(400);
  const key="admin/pages/faqs",before=await json(key);
  const value={...pageValue,groups:[{name:"Area",questions:[{question:"Where?",answer:"Here",answerRich:doc(p("Here"),cmsImage(id))}]}]};
  const edit={...cms(value),revision:before.revision,published:before.published,imageRevisions:{[id]:1},publish:false};
  for(const ref of ["A".repeat(32),"cms_"+"A".repeat(32)])
    expect((await call(key,"PATCH",{...edit,value:{...pageValue,bodyRich:doc(p("Copy"),cmsImage(ref))}})).status).toBe(400);
  const guidelinesDesk=await json("admin/pages/guidelines");
  // The guidelines route only renders a body. Invisible answers must not publish a file.
  expect((await call("admin/pages/guidelines","PATCH",{...edit,publish:true,revision:guidelinesDesk.revision,published:guidelinesDesk.published})).status).toBe(400);
  const draft=await json(key,"PATCH",edit);
  expect((await call(publicFile,"GET",undefined,null)).status).toBe(404);
  expect((await call(privateFile,"DELETE",{revision:1})).status).toBe(409);
  const live=await json(key,"PATCH",{...edit,publish:true,revision:draft.revision});
  const file=await call(publicFile,"GET",undefined,null);
  expect(file.status).toBe(200);
  expect(file.headers.get("content-type")).toBe("image/webp");
  const tag=file.headers.get("etag");
  const conditional=()=>fetch(base+"/"+publicFile,{headers:{"If-None-Match":tag}});
  expect((await conditional()).status).toBe(304);
  expect((await call("public/media/"+id+"/thumb","GET",undefined,null)).status).toBe(404);
  await json(privateFile,"PATCH",{revision:1,altText:"Changed default"});
  const view=(await json("public/pages/faqs","GET",undefined,null)).value;
  expect(view.images[0]).toMatchObject({altText:"Harbour view",caption:"Survey",credit:"Team"});
  expect(JSON.stringify(view)).not.toMatch(/rights|uploadedBy|admin\/media/);
  const update={...edit,publish:true,revision:live.revision,published:live.published};
  expect((await call(key,"PATCH",update)).status).toBe(409);
  await json(key,"PATCH",{...update,value:pageValue});
  expect((await conditional()).status).toBe(404);
  expect((await call(privateFile,"DELETE",{revision:2})).status).toBe(409);
  const guidelines=await json("admin/guidelines");
  await json("admin/guidelines","PATCH",{revision:guidelines.revision??0,body:"",rich:doc(p(pageValue.body),cmsImage(id)),imageRevisions:{[id]:2}});
  expect((await json("public/guidelines")).images[0].altText).toBe("Changed default");
  expect((await conditional()).status).toBe(304);
  const legal=await json("admin/pages/terms");
  await json("admin/pages/terms","PATCH",{...edit,revision:legal.revision,published:legal.published,imageRevisions:{[id]:2}});
  expect((await call("admin/pages/terms","PATCH",{...edit,publish:true,revision:legal.revision+1,imageRevisions:{[id]:2}})).status).toBe(403);
},40000);
