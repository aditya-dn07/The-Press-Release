/* global __dirname */
// Disposable, loopback-only fixture shared by the HTTP suite and Playwright.
const {Client}=require('pg');
const console=require('node:console');
const {randomUUID,randomBytes}=require('node:crypto');
const {execFileSync,spawn}=require('node:child_process');
const {once}=require('node:events');
const {createServer}=require('node:net');
const {setTimeout:delay}=require('node:timers/promises');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const cwd=path.resolve(__dirname,'..');

// Only names and upload roots created here can be used as a clone source.
const fixture=origin=>provision(origin);
const browserTemplate=origin=>provision(origin,null,true);
async function provision(origin,source,prepare=false){
  const local={};
  require('dotenv').config({path:path.join(cwd,'.env'),processEnv:local,quiet:true});
  const env={...local,...process.env};
  const url=new URL(env.DATABASE_URL);
  if(url.hostname!=='127.0.0.1'||url.port!=='55432'||url.pathname!=='/press_release'||url.search||url.hash) throw Error('Local Compose PostgreSQL required');
  const admin=new Client({connectionString:url.href});
  await admin.connect();
  const name='test_public_'+randomUUID().replaceAll('-','');
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'press-public-outbox-'));
  const uploads=fs.mkdtempSync(path.join(os.tmpdir(),'press-media-'));
  let created=false,db,connectionFailure;
  const databaseError=error=>{connectionFailure??=error;console.error("Disposable PostgreSQL connection interrupted", {database:name,code:error.code,message:error.message});};
  admin.on("error",databaseError);
  const servers=[],apiServers=new Map(),apiLogs=new Map();
  async function stopApi(base){const child=apiServers.get(base);if(child&&child.exitCode===null&&child.signalCode===null){const closed=once(child,'close');child.kill();await closed;}apiServers.delete(base);}
  async function close(){
    try{
      for(const child of servers) if(child.exitCode===null && child.signalCode===null){const exited=once(child,'exit');child.kill();await exited;}
      if(db) await db.end();
      if(created) await admin.query('DROP DATABASE '+name);
    }finally{await admin.end();fs.rmSync(dir,{recursive:true,force:true});fs.rmSync(uploads,{recursive:true,force:true});}
  }
  try{
    await admin.query('CREATE DATABASE '+name+(source?' TEMPLATE '+source.name:''));
    created=true;url.pathname='/'+name;
    Object.assign(env,{DATABASE_URL:url.href,FRONTEND_URL:origin,NODE_ENV:'test',MAIL_TRANSPORT:'local-outbox',COOKIE_SECURE:'false',
      AUTH_SECRET:randomBytes(48).toString('base64url'),MFA_ENCRYPTION_KEY:randomBytes(32).toString('base64url'),
      CONTACT_RECIPIENT:'operator@example.invalid',TEST_OUTBOX_DIRECTORY:dir,TEST_UPLOAD_DIRECTORY:uploads,CHECKPOINT_DISABLE:'1',SHOW_DEMO_CONTENT:'true',ADMIN_ENV_ENABLED:'false',ADMIN_REQUIRE_MFA:'true',ADMIN_EMAIL:'',ADMIN_PASSWORD:''});
    function run(args){execFileSync(process.execPath,args,{env,cwd,stdio:'pipe',timeout:60000});}
    function seed(){ for(const script of ['seed','seed-demo','seed-public','seed-launch','seed-media']) run(['dist/'+script+'.js']); }
    if(source){
      fs.cpSync(source.uploads,uploads,{recursive:true});
    }else{
      run(['node_modules/prisma/build/index.js','migrate','deploy']);
      seed();
    }
    // No API or client opens the template. Every child has its own database,
    // uploads, outbox, authentication keys, rate limits and process lifetime.
    if(prepare)return {
      create:()=>provision(origin,{name,uploads}),
      close,
    };
    db=new Client({connectionString:url.href});await db.connect();
    db.on("error",databaseError);
    console.info("Disposable PostgreSQL fixture",name,(await db.query("SELECT pg_postmaster_start_time()::text AS started")).rows[0].started);
    async function api(demo,capture=false,owner,inbox=false){
      const listener=createServer();listener.listen(0,'127.0.0.1');await once(listener,'listening');
      const port=listener.address().port;await new Promise(resolve=>listener.close(resolve));
      const base='http://127.0.0.1:'+port;
      const child=spawn(process.execPath,['dist/main.js'],{env:{...env,ADMIN_CONTACT_INBOX:String(inbox),PORT:String(port),SHOW_DEMO_CONTENT:String(demo),ADMIN_ACCOUNT_EMAIL:owner?.accountEmail??'',...(owner?{ADMIN_ENV_ENABLED:'true',ADMIN_REQUIRE_MFA:'false',ADMIN_EMAIL:owner.email,ADMIN_PASSWORD:owner.password}: {})},cwd,stdio:capture?'pipe':'ignore',windowsHide:true});
      if(capture){apiLogs.set(base,'');for(const stream of [child.stdout,child.stderr])stream.on('data',chunk=>apiLogs.set(base,(apiLogs.get(base)+chunk.toString()).slice(-4000000)));}
      servers.push(child);apiServers.set(base,child);
      for(let n=0;n<100;n++){
        if(child.exitCode!==null) throw Error('Local fixture API exited');
        if((await fetch(base+'/health/ready').catch(()=>null))?.ok) return base;
        await delay(100);
      }
      throw Error('Local fixture API did not become ready');
    }
    async function passwordOnlyOwner(){
      const owner={email:randomUUID()+'@example.invalid',password:randomBytes(24).toString('base64url'),name:'Environment Owner'};
      // Only this helper's generated test_public_* database is affected.
      await db.query('DELETE FROM staff_assignment');
      const {PrismaClient}=await import('../dist/generated/prisma/client.js'),{createAdapter}=await import('../dist/prisma.service.js');
      const {syncEnvironmentAdministrator}=await import('../dist/staff/environment-admin.js');
      const client=new PrismaClient({adapter:createAdapter(url.href)});
      try{await syncEnvironmentAdministrator(client,owner);}finally{await client.$disconnect();}
      return {...owner,base:await api(true,false,owner)};
    }
    return {db,dir,uploads,seed,api,passwordOnlyOwner,logs:base=>apiLogs.get(base)??'',stopApi,close,check:()=>{if(connectionFailure)throw connectionFailure;},base:await api(true)};
  }catch(error){await close();throw error;}
}
// Additional private records for rendered RSS, sitemap, newsroom and detail checks.
async function seedVisibilityEdges(db){
  await db.query('BEGIN');
  try {
    for(const state of ['future','suspended','denied']){
      const {rows:[org]}=await db.query(`INSERT INTO organisation(name,slug,"verificationStatus","isDemo","newsroomActive")
        VALUES ($1,$1,$2,true,true) RETURNING id`,['edge-'+state,state==='future'?'verified':state]);
      const {rows:[release]}=await db.query(`INSERT INTO "Release"(title,slug,status,"isDemo","publishedAt",featured,"organisationId","updatedAt")
        VALUES ($1,$1,'Published',true,$2,true,$3,now()) RETURNING id`,
        ['edge-'+state,state==='future'?'2099-01-01T00:00:00Z':'2026-02-02T00:00:00Z',org.id]);
      await db.query(`INSERT INTO "ReleaseVersion"(number,snapshot,"releaseId","organisationId","submittedById")
        SELECT 1,jsonb_build_object('title',$1::text),$2,$3,"submittedById" FROM "ReleaseVersion" LIMIT 1`,['edge-'+state,release.id,org.id]);
      await db.query(`INSERT INTO "ReleaseIndustry" ("releaseId","organisationId","industryId") SELECT $1,$2,id FROM "Industry" WHERE slug='technology'`,[release.id,org.id]);
      await db.query(`INSERT INTO "ReleaseRegion" ("releaseId","organisationId","regionId") SELECT $1,$2,id FROM "Region" WHERE slug='auckland'`,[release.id,org.id]);
    }
    await db.query('COMMIT');
  }catch(error){await db.query('ROLLBACK');throw error;}
}
module.exports={fixture,browserTemplate,seedVisibilityEdges};
