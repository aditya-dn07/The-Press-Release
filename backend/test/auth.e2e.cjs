const { beforeEach, afterEach, jest: jestApi } = require('@jest/globals');
const console = require('node:console');
const { Client } = require('pg');
const { randomUUID, randomBytes } = require('node:crypto');
const { execFile, execFileSync } = require('node:child_process');
const { setTimeout: delay } = require('node:timers/promises');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
require('dotenv').config({ quiet: true });
const origin = 'http://localhost:31337';
const database = 'test_auth_' + randomUUID().replaceAll('-', '');
let admin, sql, app, base, mailbox, identity, createApplication, MailPort, IdentityService;
const originalUrl = process.env.DATABASE_URL;
const pass = () => randomBytes(24).toString('base64url');
const existingReader = { id: randomUUID(), email: randomUUID()+'@example.invalid', password: pass() };
const tokenOf = msg => new URL(msg.url).hash.slice(1);
const count = async (table, suffix = '', args = []) => Number((await sql.query('SELECT count(*) FROM '+table+' '+suffix, args)).rows[0].count);
const migrate = args => execFileSync(process.execPath, ['node_modules/prisma/build/index.js','migrate','deploy',...args], {
  env: process.env, encoding: 'utf8', stdio: ['ignore','pipe','pipe'],
});

beforeAll(async () => {
  const u = new URL(originalUrl);
  if (!['postgres:', 'postgresql:'].includes(u.protocol) || u.search || u.hash ||
      u.hostname !== '127.0.0.1' || !u.port || !['/identity_core_test','/press_release'].includes(u.pathname)
      || (u.pathname === '/press_release' && u.port !== '55432')) throw Error('Local Compose database required');
  admin = new Client({ connectionString: u.href, connectionTimeoutMillis: 2000 });
  await admin.connect();
  await admin.query('CREATE DATABASE ' + database);
  u.pathname = '/' + database;
  Object.assign(process.env, { DATABASE_URL: u.href, NODE_ENV: 'test', PORT: '3100', FRONTEND_URL: origin,
    AUTH_SECRET: pass()+pass(), MFA_ENCRYPTION_KEY:randomBytes(32).toString('base64url'), COOKIE_SECURE: 'false', MAIL_TRANSPORT: 'test' });
  sql = new Client({ connectionString: u.href });
  await sql.connect();
  // Exercise the real migration engine on previously seeded 2.1 data.
  const scratch = fs.mkdtempSync(path.join(os.tmpdir(), 'press-auth-upgrade-'));
  try {
    const initial = '202612070001_reference_data';
    fs.cpSync(path.resolve('prisma/migrations',initial),path.join(scratch,'migrations',initial),{ recursive:true });
    fs.copyFileSync(path.resolve('prisma/migrations/migration_lock.toml'),path.join(scratch,'migrations/migration_lock.toml'));
    const configFile = path.join(scratch,'baseline.config.mjs');
    fs.writeFileSync(configFile,'export default { schema: '+JSON.stringify(path.resolve('prisma/schema.prisma'))+
      ', migrations: { path: '+JSON.stringify(path.join(scratch,'migrations'))+' }, datasource: { url: process.env.DATABASE_URL } };');
    expect(migrate(['--config',configFile])).toContain(initial);
    execFileSync(process.execPath, ['dist/seed.js'], { env:process.env });
    const authCore = '202612090002_auth_core';
    fs.cpSync(path.resolve('prisma/migrations', authCore), path.join(scratch, 'migrations', authCore), { recursive: true });
    expect(migrate(['--config', configFile])).toContain(authCore);
    await sql.query(
      'INSERT INTO auth_user (id, email, name, "emailVerifiedAt") VALUES ($1, $2, $3, now())',
      [existingReader.id, existingReader.email, 'Migration fixture'],
    );
    const argon2 = require('argon2');
    const passwordHash = await argon2.hash(existingReader.password, { type: argon2.argon2id, memoryCost: 19456, timeCost: 2, parallelism: 1 });
    await sql.query('INSERT INTO credential ("userId", "passwordHash") VALUES ($1, $2)', [existingReader.id, passwordHash]);
    for (const name of ['202612090003_organisation_membership', '202612090004_first_admin_bootstrap']) {
      fs.cpSync(path.resolve('prisma/migrations', name), path.join(scratch, 'migrations', name), { recursive: true });
    }
    expect(migrate(['--config', configFile])).toContain('202612090004_first_admin_bootstrap');
    await sql.query('INSERT INTO staff_assignment ("userId",role) VALUES ($1,$2)', [existingReader.id,'administrator']);
    const previousCreated = (await sql.query('SELECT "createdAt" FROM staff_assignment WHERE "userId"=$1', [existingReader.id])).rows[0].createdAt;
    // Apply the exact b3a15d2 migration set before the new closeout migrations.
    for (const name of ['202612090005_permission_boundary', '202612090006_publisher_activation', '202612090007_organisation_team']) {
      fs.cpSync(path.resolve('prisma/migrations', name), path.join(scratch, 'migrations', name), { recursive: true });
    }
    expect(migrate(['--config', configFile])).toContain('202612090007_organisation_team');
    for (const name of ['202612090008_invitation_issuance', '202612090009_staff_mfa']) {
      fs.cpSync(path.resolve('prisma/migrations',name),path.join(scratch,'migrations',name),{recursive:true});
    }
    const upgraded = migrate(['--config',configFile]);
    expect(upgraded).toContain('202612090008_invitation_issuance');
    expect((await sql.query('SELECT granted_by, granted_at, revoked_at FROM staff_assignment WHERE "userId"=$1', [existingReader.id])).rows)
      .toEqual([{granted_by:null, granted_at:previousCreated, revoked_at:null}]);
    await sql.query('DELETE FROM staff_assignment WHERE "userId"=$1', [existingReader.id]);
    console.info(upgraded.split('\n').filter(line=>/Applying migration|successfully applied/.test(line)).join('\n'));
    expect(migrate([])).toContain('202612100010_phase2_foundation');
    expect(migrate([])).toMatch(/no pending migrations/i);
    expect(await count('"Region"')).toBe(16);
    expect(await count('"Industry"')).toBe(2);
  } finally { fs.rmSync(scratch,{recursive:true,force:true}); }
  ({createApplication} = await import('../dist/application.js'));
  ({MailPort} = await import('../dist/auth/mail.js'));
  ({IdentityService} = await import('../dist/auth/identity.service.js'));
});

beforeEach(async () => {
  await sql.query('DELETE FROM mfa_attempt'); // Disposable fixture isolation, never an app counter-reset API.
  app = await createApplication();
  await app.listen(0,'127.0.0.1');
  base='http://127.0.0.1:'+app.getHttpServer().address().port;
  mailbox=app.get(MailPort);
  identity=app.get(IdentityService);
});
afterEach(async () => { if(app) await app.close(); app=undefined; });
afterAll(async () => {
  if(sql) await sql.end();
  if(admin) { try {await admin.query('DROP DATABASE IF EXISTS '+database)} finally {await admin.end()} }
  process.env.DATABASE_URL=originalUrl;
});

function api(route, body, session, options={}) {
  return fetch(base+route,{method: options.method ?? (body===undefined?'GET':'POST'),
    headers:{Origin:origin, ...(body===undefined?{}:{'Content-Type':'application/json'}),
      ...(session?{Cookie:session.cookie,'X-CSRF-Token':session.csrf}:{}),...options.headers},
    body:body===undefined?undefined:JSON.stringify(body),redirect:'manual'});
}

async function signup(){
  const email=randomUUID()+'@example.invalid',password=pass(),name='Test Reader';
  expect((await api('/auth/register',{name,email,password})).status).toBe(202);
  const challenge=tokenOf(mailbox.take(email,'verify_email'));
  const id=(await sql.query('SELECT id FROM auth_user WHERE email=$1',[email])).rows[0].id;
  return {email,password,id,name,challenge};
}
async function verified(){
  const u=await signup();
  expect((await api('/auth/verify-email',{token:u.challenge})).status).toBe(204);
  return u;
}
async function login(u){
  const res=await api('/auth/login',{email:u.email,password:u.password});
  expect(res.status).toBe(200);
  const header=res.headers.get('set-cookie');
  expect(header).toMatch(/; Path=\/; HttpOnly; SameSite=Lax; Max-Age=/);
  return {cookie:header.split(';')[0],csrf:(await res.json()).csrfToken,
    maskedHeader:header.replace(/=[^;]+;/,'=[MASKED];')};
}
async function resetToken(u){
  expect((await api('/auth/password-reset/request',{email:u.email})).status).toBe(202);
  return tokenOf(mailbox.take(u.email,'reset_password'));
}
async function auditFailure(action,run){
  await sql.query('ALTER TABLE audit_event ADD CONSTRAINT test_reject_event CHECK (action <> '+ "'" + action + "') NOT VALID");
  try{await run()}finally{await sql.query('ALTER TABLE audit_event DROP CONSTRAINT test_reject_event')}
}
const loginBody=u=>({email:u.email,password:u.password});
const statusOf=async response=>(await response).status;

it('keeps session polling separate from sign-in and reports when to retry',async()=>{
  async function checkSession(session){
    const response=await api('/me',undefined,session);
    await response.json();
    return response;
  }
  for(let i=0;i<125;i++)expect((await checkSession()).status).toBe(401);
  const user=await verified(),session=await login(user);
  for(let i=0;i<120;i++)expect((await checkSession(session)).status).toBe(200);
  const limited=await checkSession(session);
  expect(limited.status).toBe(429);
  expect(Number(limited.headers.get('retry-after'))).toBeGreaterThan(0);
  expect(Number(limited.headers.get('retry-after'))).toBeLessThanOrEqual(60);
  expect(limited.headers.get('cache-control')).toBe('no-store');
  await login(user);
});

function bootstrap(id, env = process.env) {
  return new Promise((resolve, reject) => {
    execFile(process.execPath, ['dist/staff/bootstrap-first-admin.js', '--user-id', id],
      { env, timeout: 15000 }, (error, stdout, stderr) => {
        if (error && typeof error.code !== 'number') return reject(error);
        resolve({ code: error?.code ?? 0, stdout, stderr });
      });
  });
}

async function checkUnusedBootstrapPreconditions() {
  const unverified = await signup();
  const suspended = await verified();
  await sql.query("UPDATE auth_user SET status='suspended' WHERE id=$1",[suspended.id]);
  for (const id of [unverified.id, suspended.id, randomUUID()]) {
    expect(await bootstrap(id)).toMatchObject({ code: 1, stderr: expect.stringContaining('active, verified') });
  }
  expect((await bootstrap('invalid')).stderr).toContain('Usage');
  for (const override of [{ NODE_ENV: 'production' }, { DATABASE_URL: 'postgresql://example.invalid/test' }]) {
    expect(await bootstrap(unverified.id, { ...process.env, ...override })).toMatchObject({
      code: 1, stderr: expect.stringContaining('local development or test'),
    });
  }
  const existing = await verified();
  await sql.query("INSERT INTO staff_assignment (\"userId\", role) VALUES ($1, 'administrator')", [existing.id]);
  try {
    expect(await bootstrap(existing.id)).toMatchObject({ code: 1, stderr: expect.stringContaining('closed') });
    expect(await count('staff_assignment')).toBe(1);
    expect(await count('audit_event', "WHERE action='first_admin_bootstrapped'")).toBe(0);
  } finally {
    await sql.query('DELETE FROM staff_assignment WHERE "userId"=$1', [existing.id]);
  }
}

it('rolls bootstrap back on audit failure and commits exactly once across concurrent operator processes', async () => {
  await checkUnusedBootstrapPreconditions();
  const candidates = [];
  for (let i = 0; i < 10; i++) candidates.push(await verified());
  const sessions = [];
  for (const candidate of candidates) sessions.push(await login(candidate));
  const action = 'first_admin_bootstrapped';
  const auditCount = () => count('audit_event', 'WHERE action=$1', [action]);
  await auditFailure(action, async () => {
    expect(await bootstrap(candidates[0].id)).toMatchObject({ code: 1, stdout: '', stderr: expect.stringContaining('Bootstrap failed') });
    expect(await count('staff_assignment')).toBe(0);
    expect(await auditCount()).toBe(0);
    expect(await statusOf(api('/me', undefined, sessions[0]))).toBe(200);
  });

  // Hold all ten CLI connections at the contested lock so a sequential run cannot pass.
  await sql.query('BEGIN');
  let attempts;
  try {
    await sql.query('LOCK TABLE staff_assignment IN SHARE MODE');
    attempts = Promise.all(candidates.map(user => bootstrap(user.id)));
    let waiting = 0;
    for (let poll = 0; poll < 300 && waiting < 10; poll++) {
      const locks = await sql.query(`SELECT count(*)::int AS n FROM pg_locks
        WHERE database = (SELECT oid FROM pg_database WHERE datname = current_database())
          AND relation = 'staff_assignment'::regclass AND mode = 'ShareRowExclusiveLock' AND NOT granted`);
      waiting = locks.rows[0].n;
      if (waiting < 10) await delay(20);
    }
    expect(waiting).toBe(10);
  } finally {
    await sql.query('ROLLBACK');
  }
  const results = await attempts;
  expect(results.map(result => result.code).sort()).toEqual([0, ...Array(9).fill(1)]);
  const winner = results.findIndex(result => result.code === 0);
  const loser = winner === 0 ? 1 : 0;
  expect(results[loser].stderr).toContain('closed');
  const id = candidates[winner].id;
  expect((await sql.query('SELECT "userId", role, state FROM staff_assignment')).rows)
    .toEqual([{ userId: id, role: 'administrator', state: 'pending_mfa' }]);
  expect((await sql.query('SELECT actor, object FROM audit_event WHERE action=$1', [action])).rows)
    .toEqual([{ actor: null, object: id }]);
  expect(await statusOf(api('/me', undefined, sessions[winner]))).toBe(401);
  expect(await statusOf(api('/me', undefined, sessions[loser]))).toBe(200);
  const readerSession = await login(candidates[winner]);
  expect((await (await api('/me', undefined, readerSession)).json()).role).toBe('Reader');
  expect((await (await api('/me', undefined, readerSession)).json()).session.restricted).toBe(true);
  expect((await createOrg(readerSession)).status).toBe(403);
  expect((await api('/admin/organisations/'+randomUUID()+'/verify',{note:'Local test evidence'},readerSession)).status).toBe(403);
  const assured=await enrolAndAssure(readerSession);
  expect((await (await api('/me',undefined,assured.session)).json()).session.assuranceLevel).toBe('mfa');
  const publisher=await (await createOrg(sessions[loser])).json();
  expect((await requestOrgVerification(sessions[loser])).status).toBe(201);
  expect((await api('/admin/organisations/'+publisher.id+'/verify',{note:'Local test evidence'},assured.session)).status).toBe(201);

  await sql.query('UPDATE staff_assignment SET revoked_at=clock_timestamp() WHERE "userId"=$1', [id]);
  expect(await bootstrap(id)).toMatchObject({ code: 1, stderr: expect.stringContaining('closed') });
  await sql.query("UPDATE auth_user SET status='suspended' WHERE id=$1", [id]);
  expect(await bootstrap(candidates[loser].id)).toMatchObject({ code: 1, stderr: expect.stringContaining('closed') });

  // Even losing the last assignment must not turn bootstrap into account recovery.
  await sql.query('DELETE FROM staff_assignment WHERE "userId"=$1', [id]);
  expect(await bootstrap(id)).toMatchObject({ code: 1, stderr: expect.stringContaining('closed') });
  expect(await count('staff_assignment')).toBe(0);
  expect(await auditCount()).toBe(1);
  console.info('Bootstrap audit fault: 0 assignments, 0 events, original session 200. Concurrent CLI: 10 waiting, 1 winner, 9 refusals, 1 Administrator pending MFA, 1 audit event. Retry after revocation, suspension and assignment deletion: refused.');
});

it('preserves a verified 2.2a Reader and gives them an empty organisation list after upgrade', async () => {
  const session = await login(existingReader);
  const me = await api('/me', undefined, session);
  expect((await me.json()).id).toBe(existingReader.id);
  const response = await api('/me/organisations', undefined, session);
  expect(response.status).toBe(200);
  expect(await response.json()).toEqual([]);
  expect(await statusOf(api('/me/organisations'))).toBe(401);
});

it('lists only the session subject’s active memberships and enforces one row per organisation and user', async () => {
  const owner = await verified();
  const contributor = await verified();
  const session = await login(owner);
  const otherSession = await login(contributor);
  const first = randomUUID();
  const second = randomUUID();
  await sql.query('INSERT INTO organisation (id, name) VALUES ($1, $2), ($3, $4)', [first, 'First', second, 'Second']);
  const addMember = 'INSERT INTO organisation_membership ("organisationId", "userId", role) VALUES ($1, $2, $3)';
  await sql.query(addMember, [first, owner.id, 'client_owner']);
  await sql.query(addMember, [second, contributor.id, 'client_contributor']);
  await expect(sql.query(addMember, [first, owner.id, 'client_contributor'])).rejects.toMatchObject({ code: '23505' });
  const response = await api('/me/organisations?userId='+contributor.id+'&organisationId='+second, undefined, session);
  expect(response.status).toBe(200);
  expect(response.headers.get('cache-control')).toBe('no-store');
  expect(await response.json()).toEqual([{ role: 'client_owner', organisation: { id: first, name: 'First', verificationStatus: 'pending_verification' } }]);
  expect(await (await api('/me/organisations', undefined, otherSession)).json()).toEqual([
    { role: 'client_contributor', organisation: { id: second, name: 'Second', verificationStatus: 'pending_verification' } },
  ]);
  await sql.query('UPDATE organisation_membership SET "revokedAt"=now() WHERE "userId"=$1', [owner.id]);
  expect(await (await api('/me/organisations', undefined, session)).json()).toEqual([]);
});

it('requires verified email, derives /me from the session, and returns 401 after logout',async()=>{
  const u=await signup();
  expect(await statusOf(api('/auth/login',loginBody(u)))).toBe(401);
  expect(await statusOf(api('/me'))).toBe(401);
  expect(await statusOf(api('/auth/verify-email?token='+u.challenge))).toBe(404);
  expect(await statusOf(api('/auth/verify-email',{token:u.challenge}))).toBe(204);
  const session=await login(u);
  const me=await api('/me?userId='+randomUUID(),undefined,session);
  expect((await me.json()).id).toBe(u.id);
  const logout=await api('/auth/logout',{},session);
  expect(logout.status).toBe(204);
  expect(logout.headers.get('set-cookie')).toContain('Max-Age=0');
  expect(await statusOf(api('/me',undefined,session))).toBe(401);
  console.info('Auth flow: register 202, verify 204, login 200, me 200, logout 204, me 401.');
  console.info('Set-Cookie '+session.maskedHeader);
  console.info('Set-Cookie '+logout.headers.get('set-cookie'));
});

it('rolls back the session INSERT and sends no cookie when the login audit INSERT fails',async()=>{
  const u=await verified();
  await auditFailure('login_success',async()=>{
    const res=await api('/auth/login',loginBody(u));
    const sessions=await count('auth_session','WHERE "userId"=$1',[u.id]);
    const events=await count('audit_event',"WHERE action='login_success' AND actor=$1",[u.id]);
    expect([res.status,res.headers.getSetCookie().length,sessions,events]).toEqual([500,0,0,0]);
    console.info('Audit fault: HTTP 500, Set-Cookie headers 0, persisted sessions 0, login_success events 0.');
  });
  const session=await login(u);
  expect(await count('auth_session','WHERE "userId"=$1',[u.id])).toBe(1);
  expect(await count('audit_event',"WHERE action='login_success' AND actor=$1",[u.id])).toBe(1);
  expect(await statusOf(api('/me',undefined,session))).toBe(200);
});

it.each(['verify_email','reset_password'])('consumes %s once under ten concurrent requests',async purpose=>{
  const verify=purpose==='verify_email';
  const u=verify?await signup():await verified();
  const token=verify?u.challenge:await resetToken(u);
  const route=verify?'/auth/verify-email':'/auth/password-reset/confirm';
  const body=verify?{token}:{token,newPassword:pass()};
  const responses=await Promise.all(Array.from({length:10},()=>api(route,body)));
  const codes=responses.map(r=>r.status).sort();
  expect(codes).toEqual([204,...Array(9).fill(400)]);
  expect(responses.flatMap(r=>r.headers.getSetCookie())).toHaveLength(0);
  expect(await statusOf(api(route,body))).toBe(400);
  expect(await count('audit_event','WHERE actor=$1 AND action=$2',[u.id,verify?'email_verified':'password_reset_completed'])).toBe(1);
  console.info(purpose+' concurrent: '+codes.join(',')+'; sequential replay 400; cookies 0; success audit events 1');
});

it.each(['verify_email','reset_password'])('rejects expired and suspended %s challenges without consuming them',async purpose=>{
  const verify=purpose==='verify_email',u=verify?await signup():await verified();
  const token=verify?u.challenge:await resetToken(u);
  const route=verify?'/auth/verify-email':'/auth/password-reset/confirm';
  const body=verify?{token}:{token,newPassword:pass()};
  await sql.query('UPDATE auth_challenge SET "expiresAt"=now() WHERE "userId"=$1',[u.id]);
  expect(await statusOf(api(route,body))).toBe(400);
  await sql.query("UPDATE auth_challenge SET \"expiresAt\"=now()+interval '1 hour' WHERE \"userId\"=$1",[u.id]);
  await sql.query("UPDATE auth_user SET status='suspended' WHERE id=$1",[u.id]);
  expect(await statusOf(api(route,body))).toBe(400);
  expect(await count('auth_challenge','WHERE "userId"=$1 AND purpose=$2 AND "consumedAt" IS NOT NULL',[u.id,purpose])).toBe(0);
});

it('returns uniform responses for existing and absent addresses',async()=>{
  const email= randomUUID()+'@example.invalid', data={email,name:'Fixture',password:pass()};
  async function ack(res){return [(await res).status, await (await res).text()]}
  expect(await ack(api('/auth/register',data))).toEqual(await ack(api('/auth/register',{...data,email:email.toUpperCase()})));
  for(const route of ['/auth/verification/resend','/auth/password-reset/request']){
    expect(await ack(api(route,{email}))).toEqual(await ack(api(route,{email:randomUUID()+'@example.invalid'})));
  }
});

it('isolates own sessions, enforces Origin and CSRF, and revokes reset and expired sessions',async()=>{
  const u=await verified(), a=await login(u), b=await login(u), other=await login(await verified());
  const sessions=await (await api('/auth/sessions',undefined,a)).json();
  expect(sessions).toHaveLength(2);
  const target=sessions[0].id;
  expect(await statusOf(api('/auth/sessions/'+target,undefined,other,{method:'DELETE'}))).toBe(404);
  for(const headers of [{Origin:'http://localhost:9'},{'X-CSRF-Token':'invalid'}]){
    expect(await statusOf(api('/auth/logout',{},a,{headers}))).toBe(403);
  }
  const allowed=await api('/health',undefined,null,{method:'OPTIONS',headers:{'Access-Control-Request-Method':'POST'}});
  const denied=await api('/health',undefined,null,{method:'OPTIONS',headers:{Origin:'http://localhost:9','Access-Control-Request-Method':'POST'}});
  expect(allowed.headers.get('access-control-allow-origin')).toBe(origin);
  expect(denied.headers.get('access-control-allow-origin')).toBeNull();
  const replacement=pass();
  expect(await statusOf(api('/auth/password-reset/confirm',{token:await resetToken(u),newPassword:replacement}))).toBe(204);
  for(const s of [a,b])expect(await statusOf(api('/me',undefined,s))).toBe(401);
  const fresh=await login({...u,password:replacement});
  await sql.query('UPDATE auth_session SET "expiresAt"=now() WHERE "userId"=$1',[u.id]);
  expect(await statusOf(api('/me',undefined,fresh))).toBe(401);
});

it('rolls back registration, reset, change and revocation on audit failure',async()=>{
  const email=randomUUID()+'@example.invalid';
  await auditFailure('register',async()=>{
    expect(await statusOf(api('/auth/register',{email,name:'Fixture',password:pass()}))).toBe(500);
    expect(await count('auth_user','WHERE email=$1',[email])).toBe(0);
    expect(mailbox.take(email,'verify_email')).toBeUndefined();
  });
  const u=await verified(), s=await login(u), reset=await resetToken(u);
  const next=pass(), state=async()=> (await sql.query('SELECT "passwordHash" FROM credential WHERE "userId"=$1',[u.id])).rows[0].passwordHash;
  const prior=await state();
  for(const [action,route,body] of [
    ['password_reset_completed','/auth/password-reset/confirm',{token:reset,newPassword:next}],
    ['password_changed','/auth/password/change',{currentPassword:u.password,newPassword:next}],
    ['logout','/auth/logout',{}],
  ]){
    await auditFailure(action,async()=>{
      expect(await statusOf(api(route,body,s))).toBe(500);
      expect(await statusOf(api('/me',undefined,s))).toBe(200);
      expect((await state())===prior).toBe(true);
    });
  }
  expect(await statusOf(api('/auth/password-reset/confirm',{token:reset,newPassword:next}))).toBe(204);
});

it('audits suspension, denies existing sessions on next request, and protects audit rows',async()=>{
  const u=await verified(),s=await login(u);
  const supervisor=await assuredStaff();
  await identity.suspend(u.id,await identity.resolve(supervisor.session.cookie.split('=')[1]));
  expect(await statusOf(api('/auth/login',loginBody(u)))).toBe(401);
  expect(await statusOf(api('/me',undefined,s))).toBe(401);
  expect(await count('audit_event',"WHERE object=$1 AND action='account_suspended'",[u.id])).toBe(1);
  for(const stmt of ['UPDATE audit_event SET action=action','DELETE FROM audit_event','TRUNCATE audit_event']){
    await expect(sql.query(stmt)).rejects.toThrow(/append-only/);
  }
});

it('limits auth attempts and omits identity and secret material from logs',async()=>{
  const logs=[];
  const spys=[process.stdout,process.stderr].map(stream=>jestApi.spyOn(stream,'write').mockImplementation(s=>{logs.push(String(s));return true}));
  try {
    const u=await signup();
    await api('/auth/verify-email',{token:u.challenge});
    const s=await login(u),reset=await resetToken(u);
    const factorCanary=pass(),backupCanary=pass();
    // Unexpected MFA fields and unsupported disable/recovery/role routes must not echo secrets.
    for(const route of ['/auth/mfa/verify','/auth/mfa/disable','/auth/mfa/recover','/staff/roles']) {
      await api(route,{totpSecret:factorCanary,backupCode:backupCanary,token:reset},s);
    }
    await api('/organisations',{name:'Canary',totpSecret:factorCanary,backupCode:backupCanary},s);
    const org=await (await createOrg(s)).json(), invitedEmail=randomUUID()+'@example.invalid';
    expect((await issueInvite(s,org.id,invitedEmail)).status).toBe(202);
    const invitationToken=tokenOf(mailbox.take(invitedEmail,'contributor_invite'));
    const staff=await passwordStaff(),factor=await enrolAndAssure(staff.session);
    const wrongCode=wrongTotp(factor.otp);
    expect((await api('/auth/mfa/verify',{code:wrongCode},factor.session)).status).toBe(401);
    const regenerateCode=factor.otp.generate({timestamp:Date.now()+30000});
    const regenerated=await api('/auth/mfa/backup-codes/regenerate',{code:regenerateCode},factor.session);
    expect(regenerated.status).toBe(200);const newCodes=(await regenerated.json()).backupCodes;
    const passwordSession=await login(staff.user);
    const backupSession=await rotatedMfa(await api('/auth/mfa/verify',{backupCode:newCodes[0]},passwordSession));
    const mfaCanaries=[process.env.AUTH_SECRET,process.env.MFA_ENCRYPTION_KEY,staff.user.email,staff.user.password,
      factor.uri,factor.otp.secret.base32,...factor.backupCodes,...newCodes,wrongCode,regenerateCode,
      factor.otp.generate(),factor.otp.generate({timestamp:Date.now()-30000}),
      ...[staff.session,factor.session,passwordSession,backupSession].flatMap(s=>[s.csrf,s.cookie.split('=')[1]])];
    await api('/auth/password-reset/confirm',{token:reset,newPassword:pass()});
    const text=logs.join('');
    const audit=JSON.stringify((await sql.query('SELECT * FROM audit_event WHERE actor=ANY($1::uuid[])',[[u.id,staff.user.id]])).rows);
    for(const value of [u.email,u.name,u.password,u.challenge,reset,s.csrf,s.cookie.split('=')[1],factorCanary,backupCanary,invitedEmail,invitationToken,...mfaCanaries]){
      expect(text.includes(value)).toBe(false);
      expect(audit.includes(value)).toBe(false);
    }
  } finally {spys.forEach(spy=>spy.mockRestore())}
  let last;
  for(let i=0;i<121;i++) last=await api('/auth/sessions');
  expect(last.status).toBe(429);
});
it('revokes a selected session, logs out all sessions and accepts only the changed password', async () => {
  const reader = await verified();
  const first = await login(reader);
  const second = await login(reader);
  const sessions = await (await api('/auth/sessions', undefined, first)).json();
  const revoked = await api('/auth/sessions/' + sessions[0].id, undefined, first, { method: 'DELETE' });
  expect(revoked.status).toBe(204);
  expect(await statusOf(api('/me', undefined, second))).toBe(401);
  expect(await statusOf(api('/me', undefined, first))).toBe(200);
  const third = await login(reader);
  expect(await statusOf(api('/auth/logout-everywhere', {}, first))).toBe(204);
  for (const session of [first, third]) {
    expect(await statusOf(api('/me', undefined, session))).toBe(401);
  }
  const current = await login(reader);
  const next = pass();
  expect(await statusOf(api('/auth/password/change', {currentPassword: reader.password, newPassword: next}, current))).toBe(204);
  expect(await statusOf(api('/me', undefined, current))).toBe(401);
  expect(await statusOf(api('/auth/login', loginBody(reader)))).toBe(401);
  await login({...reader, password: next});
  const hash = (await sql.query('SELECT "passwordHash" FROM credential WHERE "userId"=$1', [reader.id])).rows[0].passwordHash;
  expect(hash.startsWith('$argon2id$v=19$m=19456,t=2,p=1$')).toBe(true);
});

it('reloads account status even when an existing session row is still present', async () => {
  const reader = await verified();
  const session = await login(reader);
  await sql.query("UPDATE auth_user SET status='suspended' WHERE id=$1", [reader.id]);
  expect(await count('auth_session', 'WHERE "userId"=$1', [reader.id])).toBe(1);
  expect(await statusOf(api('/me', undefined, session))).toBe(401);
});

it('scopes client reads and writes to current membership and loses revoked access immediately', async () => {
  const { PermissionService } = await import('../dist/permissions/permission.service.js');
  const permissions = app.get(PermissionService);
  const owner = await verified(), other = await verified();
  const a = await login(owner), b = await login(other);
  const subject = await identity.resolve(a.cookie.split('=')[1]);
  const otherSubject = await identity.resolve(b.cookie.split('=')[1]);
  const org = (await sql.query('INSERT INTO organisation (name) VALUES ($1) RETURNING id', ['Boundary fixture'])).rows[0].id;
  await sql.query('INSERT INTO organisation_membership ("organisationId", "userId", role) VALUES ($1,$2,$3)', [org, owner.id, 'client_owner']);
  expect((await permissions.organisation(subject, org, 'release.edit')).organisationId).toBe(org);
  for (const action of ['org.profile','release.edit']) {
    await expect(permissions.organisation(otherSubject, org, action)).rejects.toMatchObject({status:404});
  }
  await expect(permissions.organisation(subject, randomUUID(), 'release.edit')).rejects.toMatchObject({status:404});
  await sql.query('UPDATE organisation_membership SET "revokedAt"=now() WHERE "organisationId"=$1', [org]);
  await expect(permissions.organisation(subject, org, 'release.edit')).rejects.toMatchObject({status:404});
  expect(await (await api('/me/organisations?userId='+owner.id+'&organisationId='+org, undefined, b)).json()).toEqual([]);
});

it('denies unassured staff and reloads revoked roles instead of trusting the session or caller', async () => {
  const { PermissionService } = await import('../dist/permissions/permission.service.js');
  const permissions = app.get(PermissionService), staff = await verified();
  let session = await login(staff), subject = await identity.resolve(session.cookie.split('=')[1]);
  // Staff roles are fixtures; assurance must use the actual factor flow.
  await sql.query('INSERT INTO staff_assignment ("userId",role) VALUES ($1,$2)', [staff.id,'administrator']);
  await expect(permissions.require(subject, 'org.verify')).rejects.toMatchObject({status:403});
  ({session}=await enrolAndAssure(session));
  subject=await identity.resolve(session.cookie.split('=')[1]);
  await permissions.require(subject, 'org.verify');
  for (const permission of ['bookmark.read','history.read','staff.grant','staff.revoke']) {
    await expect(permissions.require(subject, permission)).rejects.toMatchObject({status:403});
  }
  await expect(permissions.require({...subject,userId:randomUUID()}, 'org.verify')).rejects.toMatchObject({status:401});
  await sql.query('UPDATE staff_assignment SET revoked_at=clock_timestamp() WHERE "userId"=$1',[staff.id]);
  await expect(permissions.require(subject, 'org.verify')).rejects.toMatchObject({status:403});
  await sql.query("UPDATE auth_user SET status='suspended' WHERE id=$1",[staff.id]);
  expect(await statusOf(api('/me/organisations',undefined,session))).toBe(401);
});

const createOrg = (session, name = 'Synthetic publisher', key = randomUUID()) =>
  api('/organisations', {name,acceptTerms:true}, session, {headers:{'Idempotency-Key':key}});
const requestOrgVerification=session=>api('/client/verification',{statement:'Authorised fixture owner. Confirm through local test.',website:null},session);
async function assuredStaff() {
  const user = await verified();
  await sql.query('INSERT INTO staff_assignment ("userId",role) VALUES ($1,$2)', [user.id,'administrator']);
  return {user,...await enrolAndAssure(await login(user))};
}

it('activates the same Reader atomically, preserves records and deduplicates concurrent creates', async () => {
  const reader = await verified(), session = await login(reader), key = randomUUID();
  const me = await (await api('/me', undefined, session)).json();
  const records = async () => (await sql.query('SELECT u.*,c."passwordHash" FROM auth_user u JOIN credential c ON c."userId"=u.id WHERE u.id=$1',[reader.id])).rows;
  const before = await records();
  const responses = await Promise.all(Array.from({length:4},()=>createOrg(session,'Synthetic publisher',key)));
  expect(responses.map(r=>r.status)).toEqual([201,201,201,201]);
  const bodies = await Promise.all(responses.map(r=>r.json())), org = bodies[0];
  expect(bodies.every(body=>body.id===org.id && body.verificationStatus==='unverified')).toBe(true);
  expect(await count('organisation_membership','WHERE "organisationId"=$1 AND "userId"=$2 AND role=$3',[org.id,reader.id,'client_owner'])).toBe(1);
  expect(await count('audit_event',"WHERE object=$1 AND action='organisation_created'",[org.id])).toBe(1);
  expect(await records()).toEqual(before);
  expect(await (await api('/me', undefined, session)).json()).toEqual(me);
  expect(await (await api('/me/organisations',undefined,session)).json()).toEqual([{role:'client_owner',organisation:org}]);
  expect((await createOrg(session,'Different body',key)).status).toBe(409);
  expect((await api('/organisations',{name:'Injected',userId:randomUUID()},session,{headers:{'Idempotency-Key':randomUUID()}})).status).toBe(400);
});

it('returns the same private 404 for non-members and absent organisations and ignores caller IDs', async () => {
  const owner=await verified(), other=await verified(), session=await login(owner), stranger=await login(other);
  const org=await (await createOrg(session)).json();
  expect((await api('/organisations/'+org.id,undefined,session)).status).toBe(200);
  for(const id of [org.id,randomUUID(),'invalid']) {
    const response=await api('/organisations/'+id+'?userId='+owner.id+'&organisationId='+org.id,undefined,stranger);
    expect(response.status).toBe(404);
    expect(await response.json()).toMatchObject({code:'not_found',message:'Resource unavailable'});
  }
  expect((await api('/organisations/'+org.id,undefined,undefined)).status).toBe(401);
});

it('gates verification by assured current staff, denies self-verification, and stores note outside audit', async () => {
  const reader=await verified(), owner=await login(reader), org=await (await createOrg(owner)).json();
  const contributor=await verified(), c=await login(contributor);
  await sql.query('INSERT INTO organisation_membership ("organisationId","userId",role) VALUES ($1,$2,$3)',[org.id,contributor.id,'client_contributor']);
  for(const session of [owner,c]) expect((await api('/admin/organisations/'+org.id+'/verify',{note:'Local test evidence'},session)).status).toBe(403);
  const {user,session}=await assuredStaff();
  const own=await (await createOrg(session)).json();
  expect((await api('/admin/organisations/'+own.id+'/verify',{note:'Local test evidence'},session)).status).toBe(403);
  expect((await requestOrgVerification(owner)).status).toBe(201);
  const note='Synthetic private verification note '+randomUUID();
  expect((await api('/admin/organisations/'+org.id+'/verify',{note},session)).status).toBe(201);
  const stored=(await sql.query('SELECT "verificationStatus","verificationBy","verificationAt","verificationNote" FROM organisation WHERE id=$1',[org.id])).rows[0];
  expect(stored).toMatchObject({verificationStatus:'verified',verificationBy:user.id,verificationNote:note});
  expect(stored.verificationAt).toBeInstanceOf(Date);
  expect((await sql.query("SELECT actor,object FROM audit_event WHERE action='organisation_verification_approved' AND object=$1",[org.id])).rows).toEqual([{actor:user.id,object:org.id}]);
  expect((await api('/admin/organisations/'+org.id+'/reject-verification',{note:'Local test evidence',reason:'Test rejection'},session)).status).toBe(409);
  const deniedOwner=await login(await verified());
  const denied=await (await createOrg(deniedOwner,'Another synthetic publisher')).json();
  expect((await requestOrgVerification(deniedOwner)).status).toBe(201);
  expect((await api('/admin/organisations/'+denied.id+'/reject-verification',{note:'Local test evidence',reason:'Test rejection'},session)).status).toBe(201);
  expect((await api('/admin/organisations/'+randomUUID()+'/verify',{note:'Local test evidence'},session)).status).toBe(404);
  await sql.query('UPDATE staff_assignment SET revoked_at=clock_timestamp() WHERE "userId"=$1',[user.id]);
  expect((await api('/admin/organisations/'+own.id+'/verify',{note:'Local test evidence'},session)).status).toBe(403);
});

it('rolls organisation activation and verification back with a failed audit insert', async () => {
  const reader=await verified(), owner=await login(reader);
  const before=await count('organisation');
  await auditFailure('organisation_created',async()=>{
    expect((await createOrg(owner)).status).toBe(500);
    expect(await count('organisation')).toBe(before);
    expect(await count('organisation_membership','WHERE "userId"=$1',[reader.id])).toBe(0);
  });
  const org=await (await createOrg(owner)).json(),{session}=await assuredStaff();
  expect((await requestOrgVerification(owner)).status).toBe(201);
  for(const [action,route] of [['organisation_verification_approved','verify'],['organisation_verification_rejected','reject-verification']]) {
    await auditFailure(action,async()=>{
      expect((await api('/admin/organisations/'+org.id+'/'+route,route==='verify'?{note:'Synthetic'}:{note:'Synthetic',reason:'Test rejection'},session)).status).toBe(500);
      expect((await sql.query('SELECT "verificationStatus","verificationBy" FROM organisation WHERE id=$1',[org.id])).rows[0])
        .toEqual({verificationStatus:'pending_verification',verificationBy:null});
    });
  }
});

async function invitationFixture(organisationId, owner, email, expired=false) {
  const token=pass().slice(0,43).padEnd(43,'a');
  const {invitationDigest}=await import('../dist/organisations/team.service.js');
  const id=randomUUID(),digest=invitationDigest(process.env.AUTH_SECRET,token);
  await sql.query('INSERT INTO organisation_invitation (id,"organisationId",email,"invitedBy",digest,"expiresAt") VALUES ($1,$2,$3,$4,$5,$6)',
    [id,organisationId,email,owner.id,digest,new Date(Date.now()+(expired?-60000:60000))]);
  return {id,token};
}
const acceptInvite=(session,org,token)=>api('/organisations/'+org+'/invitations/accept',{token},session);

it('accepts a matching verified invitation once under concurrent and sequential replay and scopes it to one organisation',async()=>{
  const owner=await verified(),ownerSession=await login(owner),org=await (await createOrg(ownerSession)).json();
  const member=await verified(),session=await login(member),invite=await invitationFixture(org.id,owner,member.email);
  expect((await acceptInvite(session,randomUUID(),invite.token)).status).toBe(400);
  const responses=await Promise.all(Array.from({length:10},()=>acceptInvite(session,org.id,invite.token)));
  expect(responses.map(r=>r.status).sort()).toEqual([204,...Array(9).fill(400)]);
  expect((await acceptInvite(session,org.id,invite.token)).status).toBe(400);
  expect((await sql.query('SELECT role,can_submit FROM organisation_membership WHERE "organisationId"=$1 AND "userId"=$2',[org.id,member.id])).rows)
    .toEqual([{role:'client_contributor',can_submit:false}]);
  expect(await count('audit_event',"WHERE object=$1 AND action='organisation_invitation_accepted' AND \"organisationId\"=$2",[invite.id,org.id])).toBe(1);
  expect((await api('/organisations/'+org.id,undefined,session)).status).toBe(200);
});

it('rejects expired, wrong-email, revoked and unverified invitations with no membership changes',async()=>{
  const owner=await verified(),org=await (await createOrg(await login(owner))).json();
  const member=await verified(),session=await login(member),other=await verified(),wrong=await login(other);
  const expired=await invitationFixture(org.id,owner,member.email,true);
  expect((await acceptInvite(session,org.id,expired.token)).status).toBe(400);
  await sql.query('UPDATE organisation_invitation SET "revokedAt"=clock_timestamp() WHERE id=$1',[expired.id]);
  const invite=await invitationFixture(org.id,owner,member.email);
  const unverified=await signup();
  expect((await acceptInvite(wrong,org.id,invite.token)).status).toBe(400);
  expect((await acceptInvite(session,org.id,expired.token)).status).toBe(400);
  expect((await acceptInvite(undefined,org.id,invite.token)).status).toBe(401);
  expect((await api('/auth/login',loginBody(unverified))).status).toBe(401);
  await sql.query('UPDATE organisation_invitation SET "revokedAt"=clock_timestamp() WHERE id=$1',[invite.id]);
  expect((await acceptInvite(session,org.id,invite.token)).status).toBe(400);
  expect(await count('organisation_membership','WHERE "userId"=$1 OR "userId"=$2',[member.id,other.id])).toBe(0);
  expect(await count('organisation_invitation','WHERE "organisationId"=$1 AND "consumedAt" IS NOT NULL',[org.id])).toBe(0);
});

it('limits legacy submit flags to the Owner without authorising Contributor submission',async()=>{
  const owner=await verified(),o=await login(owner),org=await (await createOrg(o)).json();
  const member=await verified(),c=await login(member),other=await verified(),stranger=await login(other);
  await acceptInvite(c,org.id,(await invitationFixture(org.id,owner,member.email)).token);
  const {PermissionService}=await import('../dist/permissions/permission.service.js'),permissions=app.get(PermissionService);
  const subject=await identity.resolve(c.cookie.split('=')[1]);
  const grant='/organisations/'+org.id+'/members/'+member.id+'/submit-grant';
  await expect(permissions.organisation(subject,org.id,'release.submit')).rejects.toMatchObject({status:403});
  expect((await api(grant,{can_submit:true},c,{method:'PATCH'})).status).toBe(403);
  expect((await api(grant,{can_submit:true},stranger,{method:'PATCH'})).status).toBe(404);
  expect((await api(grant,{can_submit:true},o,{method:'PATCH'})).status).toBe(204);
  expect((await sql.query('SELECT can_submit FROM organisation_membership WHERE "organisationId"=$1 AND "userId"=$2',[org.id,member.id])).rows[0].can_submit).toBe(true);
  await expect(permissions.organisation(subject,org.id,'release.submit')).rejects.toMatchObject({status:403});
  const {allowsClientRelease}=await import('../dist/organisations/release-policy.js');
  expect(allowsClientRelease('client_contributor','release.submit','pending_verification',true)).toBe(false);
  expect((await api(grant,{can_submit:false},o,{method:'PATCH'})).status).toBe(204);
  await expect(permissions.organisation(subject,org.id,'release.submit')).rejects.toMatchObject({status:403});
  expect((await api('/organisations/'+randomUUID()+'/members/'+member.id,undefined,o,{method:'DELETE'})).status).toBe(404);
  expect((await api('/organisations/'+org.id+'/members/'+member.id,undefined,o,{method:'DELETE'})).status).toBe(204);
  expect((await api('/organisations/'+org.id,undefined,c)).status).toBe(404);
  expect(await (await api('/me/organisations',undefined,c)).json()).toEqual([]);
  expect((await api('/me',undefined,c)).status).toBe(200);
});

it('preserves the last Owner during concurrent removals and exposes no demotion/transfer action',async()=>{
  const first=await verified(),a=await login(first),org=await (await createOrg(a)).json();
  const second=await verified(),b=await login(second);
  await sql.query('INSERT INTO organisation_membership ("organisationId","userId",role) VALUES ($1,$2,$3)',[org.id,second.id,'client_owner']);
  const responses=await Promise.all([[first,a],[second,b]].map(([u,s])=>api('/organisations/'+org.id+'/members/'+u.id,undefined,s,{method:'DELETE'})));
  expect(responses.map(r=>r.status).sort()).toEqual([409,409]);
  expect(await count('organisation_membership','WHERE "organisationId"=$1 AND role=$2 AND "revokedAt" IS NULL',[org.id,'client_owner'])).toBe(2);
  const active=responses[0].status===409?[first,a]:[second,b];
  expect((await api('/organisations/'+org.id+'/members/'+active[0].id+'/submit-grant',{can_submit:false},active[1],{method:'PATCH'})).status).toBe(409);
  expect((await api('/organisations/'+org.id+'/members/'+active[0].id,{role:'client_contributor'},active[1],{method:'PATCH'})).status).toBe(404);
});

it('rolls token consumption, membership grants and revocation back when the atomic audit fails',async()=>{
  const owner=await verified(),o=await login(owner),org=await (await createOrg(o)).json();
  const member=await verified(),session=await login(member),invite=await invitationFixture(org.id,owner,member.email);
  await auditFailure('organisation_invitation_accepted',async()=>{
    expect((await acceptInvite(session,org.id,invite.token)).status).toBe(500);
    expect(await count('organisation_membership','WHERE "organisationId"=$1 AND "userId"=$2',[org.id,member.id])).toBe(0);
    expect((await sql.query('SELECT "consumedAt" FROM organisation_invitation WHERE id=$1',[invite.id])).rows[0].consumedAt).toBeNull();
  });
  expect((await acceptInvite(session,org.id,invite.token)).status).toBe(204);
  for(const [action,method,tail,body] of [
    ['organisation_submit_granted','PATCH','/submit-grant',{can_submit:true}],
    ['organisation_member_revoked','DELETE','',undefined],
  ]) {
    await auditFailure(action,async()=>{
      expect((await api('/organisations/'+org.id+'/members/'+member.id+tail,body,o,{method})).status).toBe(500);
      expect((await sql.query('SELECT "revokedAt",can_submit FROM organisation_membership WHERE "organisationId"=$1 AND "userId"=$2',[org.id,member.id])).rows[0])
        .toEqual({revokedAt:null,can_submit:false});
    });
  }
});

const issueInvite=(session,org,email,role='client_contributor')=>api('/organisations/'+org+'/invitations',{email,role},session);
it('issues through MailPort, honours TTL, atomically reissues and consumes exactly once across ten requests',async()=>{
  const owner=await verified(),o=await login(owner),org=await (await createOrg(o)).json();
  const member=await verified(),m=await login(member);
  const {AuthSettings}=await import('../dist/auth/settings.js');
  const cfg=app.get(AuthSettings).values;
  cfg.INVITATION_TTL_SECONDS=120;
  const start=Date.now();
  expect((await issueInvite(o,org.id,member.email.toUpperCase())).status).toBe(202);
  const firstMail=mailbox.take(member.email,'contributor_invite'),first=tokenOf(firstMail);
  expect(new URL(firstMail.url).origin).toBe(origin);
  expect(new URL(firstMail.url).pathname).toBe('/organisations/'+org.id+'/invitations/accept');
  expect((await issueInvite(o,org.id,member.email)).status).toBe(202);
  const second=tokenOf(mailbox.take(member.email,'contributor_invite'));
  const rows=(await sql.query('SELECT * FROM organisation_invitation WHERE "organisationId"=$1 ORDER BY "createdAt"',[org.id])).rows;
  expect(rows).toHaveLength(2);expect(rows[0].revokedAt).toBeInstanceOf(Date);
  expect(+rows[1].expiresAt-start).toBeGreaterThanOrEqual(120000);
  expect(+rows[1].expiresAt-start).toBeLessThan(123000);
  expect(JSON.stringify(rows)).not.toContain(first);expect(JSON.stringify(rows)).not.toContain(second);
  expect((await acceptInvite(m,org.id,first)).status).toBe(400);
  const responses=await Promise.all(Array.from({length:10},()=>acceptInvite(m,org.id,second)));
  expect(responses.map(r=>r.status).sort()).toEqual([204,...Array(9).fill(400)]);
  expect((await acceptInvite(m,org.id,second)).status).toBe(400);
  const events=(await sql.query('SELECT * FROM audit_event WHERE "organisationId"=$1',[org.id])).rows;
  for(const action of ['issued','reissued','accepted']) expect(events.some(e=>e.action==='organisation_invitation_'+action)).toBe(true);
  for(const value of [member.email,first,second]) expect(JSON.stringify(events)).not.toContain(value);
});

it('isolates invitation issue/list/revoke to Owners in the exact tenant and never discloses account existence',async()=>{
  const owner=await verified(),o=await login(owner),org=await (await createOrg(o)).json();
  const outsider=await verified(),x=await login(outsider),otherOrg=await (await createOrg(x)).json();
  const member=await verified(),m=await login(member);
  await sql.query('INSERT INTO organisation_membership ("organisationId","userId",role) VALUES ($1,$2,$3)',[org.id,member.id,'client_contributor']);
  for(const target of [member.email,randomUUID()+'@example.invalid']) {
    const r=await issueInvite(o,org.id,target);expect(r.status).toBe(202);expect(await r.json()).toEqual({accepted:true});
  }
  const list=await (await api('/organisations/'+org.id+'/invitations',undefined,o)).json();
  expect(list).toHaveLength(2);expect(Object.keys(list[0]).sort()).toEqual(['consumedAt','createdAt','email','expiresAt','id','revokedAt'].sort());
  expect((await issueInvite(m,org.id,outsider.email)).status).toBe(403);
  expect((await issueInvite(o,org.id,outsider.email,'client_owner')).status).toBe(400);
  for(const id of [org.id,randomUUID()]) {
    expect((await issueInvite(x,id,outsider.email)).status).toBe(404);
    expect((await api('/organisations/'+id+'/invitations',undefined,x)).status).toBe(404);
    expect((await api('/organisations/'+id+'/invitations/'+list[0].id,undefined,x,{method:'DELETE'})).status).toBe(404);
  }
  expect((await api('/organisations/'+otherOrg.id+'/invitations/'+list[0].id,undefined,x,{method:'DELETE'})).status).toBe(404);
  expect((await api('/organisations/'+org.id+'/invitations',undefined,m)).status).toBe(403);
  const fresh=await verified(),f=await login(fresh);
  await issueInvite(o,org.id,fresh.email);
  const token=tokenOf(mailbox.take(fresh.email,'contributor_invite'));
  const invitation=(await sql.query('SELECT id FROM organisation_invitation WHERE "organisationId"=$1 AND email=$2',[org.id,fresh.email])).rows[0];
  expect((await api('/organisations/'+org.id+'/invitations/'+invitation.id,undefined,o,{method:'DELETE'})).status).toBe(204);
  expect((await acceptInvite(f,org.id,token)).status).toBe(400);
});

it('serialises duplicate issuance with one active indexed slot, throttles per organisation and rolls back on audit failure',async()=>{
  const owner=await verified(),o=await login(owner),org=await (await createOrg(o)).json();
  const email=randomUUID()+'@example.invalid';
  await auditFailure('organisation_invitation_issued',async()=>{
    expect((await issueInvite(o,org.id,email)).status).toBe(500);
    expect(await count('organisation_invitation','WHERE "organisationId"=$1',[org.id])).toBe(0);
    expect(mailbox.take(email,'contributor_invite')).toBeUndefined();
  });
  const responses=await Promise.all(Array.from({length:10},()=>issueInvite(o,org.id,email)));
  expect(responses.every(r=>r.status===202)).toBe(true);
  expect(await count('organisation_invitation','WHERE "organisationId"=$1 AND "revokedAt" IS NULL AND "consumedAt" IS NULL',[org.id])).toBe(1);
  await expect(invitationFixture(org.id,owner,email)).rejects.toMatchObject({code:'23505'});
  const before=(await sql.query('SELECT * FROM organisation_invitation WHERE "organisationId"=$1 AND "revokedAt" IS NULL',[org.id])).rows;
  await auditFailure('organisation_invitation_reissued',async()=>{
    expect((await issueInvite(o,org.id,email)).status).toBe(500);
    expect((await sql.query('SELECT * FROM organisation_invitation WHERE "organisationId"=$1 AND "revokedAt" IS NULL',[org.id])).rows).toEqual(before);
  });
  await auditFailure('organisation_invitation_revoked',async()=>{
    expect((await api('/organisations/'+org.id+'/invitations/'+before[0].id,undefined,o,{method:'DELETE'})).status).toBe(500);
    expect((await sql.query('SELECT "revokedAt" FROM organisation_invitation WHERE id=$1',[before[0].id])).rows[0].revokedAt).toBeNull();
  });
  await sql.query('UPDATE invitation_rate SET count=20 WHERE "organisationId"=$1',[org.id]);
  expect((await issueInvite(o,org.id,email)).status).toBe(429);
  const otherOwner=await login(await verified());
  const other=await (await createOrg(otherOwner)).json();
  expect((await issueInvite(otherOwner,other.id,email)).status).toBe(202);
});

async function mfaEnrol(session) {
  if(Date.now()%30000>27000) await delay(31000-Date.now()%30000);
  const begin=await api('/auth/mfa/enrol/begin',{},session);expect(begin.status).toBe(200);
  const uri=(await begin.json()).otpauthUri,{URI}=await import('otpauth'),otp=URI.parse(uri);
  const confirm=await api('/auth/mfa/enrol/confirm',{code:otp.generate({timestamp:Date.now()-30000})},session);
  expect(confirm.status).toBe(200);
  const {backupCodes}=await confirm.json();
  return {otp,backupCodes,uri};
}
async function rotatedMfa(response) {
  expect(response.status).toBe(200);
  return {cookie:response.headers.get('set-cookie').split(';')[0],csrf:(await response.json()).csrfToken};
}
async function enrolAndAssure(session) {
  const enrolled=await mfaEnrol(session);
  const upgraded=await rotatedMfa(await api('/auth/mfa/verify',{code:enrolled.otp.generate()},session));
  expect(upgraded.cookie).not.toBe(session.cookie);
  expect((await api('/me',undefined,session)).status).toBe(401);
  return {...enrolled,session:upgraded,oldSession:session};
}
async function passwordStaff() {
  const user=await verified();
  await sql.query('INSERT INTO staff_assignment ("userId",role) VALUES ($1,$2)',[user.id,'administrator']);
  return {user,session:await login(user)};
}
function wrongTotp(otp) {
  const valid=[-1,0,1].map(n=>otp.generate({timestamp:Date.now()+n*30000}));
  let code='000000';while(valid.includes(code)) code=String(Number(code)+1).padStart(6,'0');
  return code;
}

it('restricts password-only staff, encrypts enrolment and rotates only after a real factor, rejecting replay and expiry',async()=>{
  const {user,session}=await passwordStaff();
  const me=await (await api('/me',undefined,session)).json();
  expect(me.session).toEqual({restricted:true,assuranceLevel:'password',mfaVerifiedAt:null,passwordOnlyAdmin:false});
  for(const route of ['/auth/sessions','/me/organisations']) expect((await api(route,undefined,session)).status).toBe(403);
  expect((await createOrg(session)).status).toBe(403);
  const {PermissionService}=await import('../dist/permissions/permission.service.js');
  await expect(app.get(PermissionService).require(await identity.resolve(session.cookie.split('=')[1]),'reader.profile')).rejects.toMatchObject({status:403});
  const first=await api('/auth/mfa/enrol/begin',{},session);expect(first.status).toBe(200);
  const firstUri=(await first.json()).otpauthUri;
  const {session:assured,otp,backupCodes,uri}=await enrolAndAssure(session);
  expect(uri).not.toBe(firstUri);
  expect(backupCodes).toHaveLength(10);expect(new Set(backupCodes).size).toBe(10);
  expect(backupCodes.every(code=>/^[A-Za-z0-9_-]{22}$/.test(code))).toBe(true);
  const factor=(await sql.query('SELECT * FROM mfa_credential WHERE user_id=$1',[user.id])).rows;
  expect(factor).toHaveLength(1);expect(factor[0].state).toBe('active');expect(factor[0].encrypted_secret).toMatch(/^v1\./);
  const backups=(await sql.query('SELECT * FROM mfa_backup_code WHERE credential_id=$1',[factor[0].id])).rows;
  for(const secret of [otp.secret.base32,uri,...backupCodes]) {
    expect(JSON.stringify(factor)).not.toContain(secret);expect(JSON.stringify(backups)).not.toContain(secret);
  }
  const after=await (await api('/me',undefined,assured)).json();
  expect(after.session).toMatchObject({restricted:false,assuranceLevel:'mfa'});expect(new Date(after.session.mfaVerifiedAt)).toBeInstanceOf(Date);
  expect((await api('/auth/sessions',undefined,assured)).status).toBe(200);
  for(const code of [otp.generate(),otp.generate({timestamp:Date.now()-300000}),wrongTotp(otp)]) {
    const denied=await api('/auth/mfa/verify',{code},assured);expect(denied.status).toBe(401);
    expect(await denied.json()).toMatchObject({code:'unauthorized',message:'Authentication required'});
  }
});

it('requires existing assurance for both replacement endpoints and password reset cannot replace a factor',async()=>{
  const {user,session}=await assuredStaff(),stolen=await login(user);
  const before=(await sql.query("SELECT * FROM mfa_credential WHERE user_id=$1 AND state='active'",[user.id])).rows;
  expect((await api('/auth/mfa/enrol/begin',{},stolen)).status).toBe(403);
  const begin=await api('/auth/mfa/enrol/begin',{},session);expect(begin.status).toBe(200);
  const {URI}=await import('otpauth'),otp=URI.parse((await begin.json()).otpauthUri);
  expect((await api('/auth/mfa/enrol/confirm',{code:otp.generate()},stolen)).status).toBe(403);
  expect((await sql.query("SELECT * FROM mfa_credential WHERE user_id=$1 AND state='active'",[user.id])).rows).toEqual(before);
  const password=pass(), reviewer=await assuredStaff();
  expect((await api('/auth/password-reset/request',{email:user.email})).status).toBe(202);
  expect(mailbox.take(user.email,'reset_password')).toBeUndefined();
  expect((await api('/staff/'+user.id+'/recovery',{action:'password'},reviewer.session)).status).toBe(204);
  const token=tokenOf(mailbox.take(user.email,'reset_password'));
  expect((await api('/auth/password-reset/confirm',{token,newPassword:password})).status).toBe(204);
  const resetSession=await login({...user,password});
  expect((await api('/auth/mfa/enrol/begin',{},resetSession)).status).toBe(403);
  expect((await sql.query("SELECT id FROM mfa_credential WHERE user_id=$1 AND state='active'",[user.id])).rows[0].id).toBe(before[0].id);
});

it('consumes backup codes once sequentially and exactly once across ten distinct sessions',async()=>{
  const {user,backupCodes}=await assuredStaff();
  await rotatedMfa(await api('/auth/mfa/verify',{backupCode:backupCodes[0]},await login(user)));
  expect((await api('/auth/mfa/verify',{backupCode:backupCodes[0]},await login(user))).status).toBe(401);
  const sessions=[];for(let i=0;i<10;i++) sessions.push(await login(user));
  const responses=await Promise.all(sessions.map(s=>api('/auth/mfa/verify',{backupCode:backupCodes[1]},s)));
  expect(responses.filter(r=>r.status===200)).toHaveLength(1);
  expect(responses.filter(r=>r.status===401)).toHaveLength(9);
  const {backupDigest}=await import('../dist/auth/mfa-crypto.js');
  const credential=(await sql.query("SELECT id FROM mfa_credential WHERE user_id=$1 AND state='active'",[user.id])).rows[0];
  expect(await count('mfa_backup_code','WHERE credential_id=$1 AND digest=$2 AND used_at IS NOT NULL',[credential.id,backupDigest(credential.id,backupCodes[1])])).toBe(1);
  expect(await count('audit_event',"WHERE actor=$1 AND action='mfa_backup_code_used'",[user.id])).toBe(2);
});

it('regenerates the entire backup set only with assurance and a fresh valid TOTP',async()=>{
  const {user,session,otp,backupCodes}=await assuredStaff(),restricted=await login(user);
  expect((await api('/auth/mfa/backup-codes/regenerate',{code:otp.generate()},restricted)).status).toBe(403);
  expect((await api('/auth/mfa/backup-codes/regenerate',{code:wrongTotp(otp)},session)).status).toBe(401);
  const code=otp.generate({timestamp:Date.now()+30000});
  const r=await api('/auth/mfa/backup-codes/regenerate',{code},session);expect(r.status).toBe(200);
  const next=(await r.json()).backupCodes;expect(next).toHaveLength(10);
  expect(next.every(c=>!backupCodes.includes(c))).toBe(true);
  expect((await api('/auth/mfa/backup-codes/regenerate',{code},session)).status).toBe(401);
  expect((await api('/auth/mfa/verify',{backupCode:backupCodes[0]},restricted)).status).toBe(401);
  await rotatedMfa(await api('/auth/mfa/verify',{backupCode:next[0]},restricted));
});

it('rolls enrolment, code consumption and session elevation back if their audit cannot commit',async()=>{
  const {user,session}=await passwordStaff();
  await auditFailure('mfa_enrolment_started',async()=>{
    expect((await api('/auth/mfa/enrol/begin',{},session)).status).toBe(500);
    expect(await count('mfa_credential','WHERE user_id=$1',[user.id])).toBe(0);
  });
  if(Date.now()%30000>27000) await delay(31000-Date.now()%30000);
  const begin=await api('/auth/mfa/enrol/begin',{},session),{URI}=await import('otpauth');
  expect(begin.status).toBe(200);const otp=URI.parse((await begin.json()).otpauthUri),confirmCode=otp.generate({timestamp:Date.now()-30000});
  await auditFailure('mfa_enrolment_confirmed',async()=>{
    expect((await api('/auth/mfa/enrol/confirm',{code:confirmCode},session)).status).toBe(500);
    const pending=(await sql.query('SELECT state,last_accepted_step FROM mfa_credential WHERE user_id=$1',[user.id])).rows[0];
    expect(pending).toEqual({state:'pending',last_accepted_step:'-1'});
    expect(await count('mfa_backup_code','WHERE credential_id=(SELECT id FROM mfa_credential WHERE user_id=$1)',[user.id])).toBe(0);
  });
  const confirm=await api('/auth/mfa/enrol/confirm',{code:confirmCode},session);expect(confirm.status).toBe(200);
  const codes=(await confirm.json()).backupCodes;
  const prior=(await sql.query('SELECT last_accepted_step FROM mfa_credential WHERE user_id=$1',[user.id])).rows[0];
  for(const action of ['mfa_session_upgraded','mfa_challenge_succeeded']) await auditFailure(action,async()=>{
    const r=await api('/auth/mfa/verify',{code:otp.generate()},session);expect(r.status).toBe(500);expect(r.headers.get('set-cookie')).toBeNull();
    expect((await sql.query('SELECT last_accepted_step FROM mfa_credential WHERE user_id=$1',[user.id])).rows[0]).toEqual(prior);
    expect((await (await api('/me',undefined,session)).json()).session.restricted).toBe(true);
    expect(await count('auth_session','WHERE "userId"=$1',[user.id])).toBe(1);
  });
  await auditFailure('mfa_backup_code_used',async()=>{
    expect((await api('/auth/mfa/verify',{backupCode:codes[0]},session)).status).toBe(500);
    expect(await count('mfa_backup_code','WHERE credential_id=(SELECT id FROM mfa_credential WHERE user_id=$1) AND used_at IS NOT NULL',[user.id])).toBe(0);
  });
  const upgraded=await rotatedMfa(await api('/auth/mfa/verify',{code:otp.generate()},session));
  expect((await api('/me',undefined,session)).status).toBe(401);
  await auditFailure('mfa_backup_codes_regenerated',async()=>{
    expect((await api('/auth/mfa/backup-codes/regenerate',{code:otp.generate({timestamp:Date.now()+30000})},upgraded)).status).toBe(500);
    const {backupDigest}=await import('../dist/auth/mfa-crypto.js');
    const credential=(await sql.query('SELECT id FROM mfa_credential WHERE user_id=$1',[user.id])).rows[0];
    expect((await sql.query('SELECT digest FROM mfa_backup_code WHERE credential_id=$1',[credential.id])).rows.map(r=>r.digest).sort())
      .toEqual(codes.map(c=>backupDigest(credential.id,c)).sort());
  });
});

it('shares per-user failure counters across API instances, rejects uniformly, and honours the fixed window',async()=>{
  const {user,session,otp,backupCodes}=await assuredStaff(),otherApp=await createApplication();
  try {
    await otherApp.listen(0,'127.0.0.1');
    const otherBase='http://127.0.0.1:'+otherApp.getHttpServer().address().port;
    const otherApi=body=>fetch(otherBase+'/auth/mfa/verify',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json',Cookie:session.cookie,'X-CSRF-Token':session.csrf},body:JSON.stringify(body)});
    for(let i=0;i<5;i++) {
      const r=i%2?await otherApi({code:wrongTotp(otp)}):await api('/auth/mfa/verify',{code:wrongTotp(otp)},session);
      expect(r.status).toBe(401);expect(await r.json()).toMatchObject({code:'unauthorized',message:'Authentication required'});
    }
    const r=await otherApi({backupCode:backupCodes[0]});expect(r.status).toBe(401);
    expect((await sql.query("SELECT failed_count FROM mfa_attempt WHERE kind='user'" )).rows).toEqual([{failed_count:5}]);
    expect(await count('audit_event',"WHERE actor=$1 AND action='mfa_challenge_failed'",[user.id])).toBe(6);
    await sql.query("UPDATE mfa_attempt SET window_started_at=clock_timestamp()-interval '6 minutes'");
    await rotatedMfa(await otherApi({backupCode:backupCodes[0]}));
  } finally {await otherApp.close()}
});

it('enforces an IP failure budget independently of the user budget',async()=>{
  const staff=[];for(let i=0;i<5;i++) staff.push(await assuredStaff());
  for(const fixture of staff.slice(0,4)) for(let i=0;i<5;i++) {
    expect((await api('/auth/mfa/verify',{code:wrongTotp(fixture.otp)},fixture.session)).status).toBe(401);
  }
  expect((await sql.query("SELECT failed_count FROM mfa_attempt WHERE kind='ip'")).rows).toEqual([{failed_count:20}]);
  expect((await api('/auth/mfa/verify',{backupCode:staff[4].backupCodes[0]},staff[4].session)).status).toBe(401);
});

it('registers only the four authorised MFA routes and applies CSRF/Origin to each',async()=>{
  const {session}=await passwordStaff();
  const routes=app.getHttpAdapter().getInstance().router.stack.filter(layer=>layer.route)
    .flatMap(layer=>Object.keys(layer.route.methods).map(method=>method.toUpperCase()+' '+layer.route.path));
  expect(routes.filter(route=>route.includes('/auth/mfa/')).sort()).toEqual([
    'POST /auth/mfa/backup-codes/regenerate','POST /auth/mfa/enrol/begin','POST /auth/mfa/enrol/confirm','POST /auth/mfa/verify',
  ]);
  expect(routes.some(route=>/mfa\/(disable|reset|recover)/.test(route))).toBe(false);
  for(const [route,body] of [['enrol/begin',{}],['enrol/confirm',{code:'000000'}],['verify',{code:'000000'}],['backup-codes/regenerate',{code:'000000'}]]) {
    for(const headers of [{Origin:'http://denied.invalid'},{'X-CSRF-Token':'invalid'}]) {
      expect((await api('/auth/mfa/'+route,body,session,{headers})).status).toBe(403);
    }
  }
  expect((await api('/auth/logout',{},session)).status).toBe(204);
  expect((await api('/me',undefined,session)).status).toBe(401);
});

it('preserves the active credential on restart and replacement rolls old factor, codes and session assurance together',async()=>{
  const {user,session,backupCodes}=await assuredStaff();
  const old=(await sql.query("SELECT * FROM mfa_credential WHERE user_id=$1 AND state='active'",[user.id])).rows[0];
  const another=await login(user);
  const a=await api('/auth/mfa/enrol/begin',{},session);expect(a.status).toBe(200);
  const b=await api('/auth/mfa/enrol/begin',{},session);expect(b.status).toBe(200);
  const {URI}=await import('otpauth'),otp=URI.parse((await b.json()).otpauthUri);
  expect((await sql.query("SELECT * FROM mfa_credential WHERE user_id=$1 AND state='active'",[user.id])).rows[0]).toEqual(old);
  expect(await count('mfa_credential','WHERE user_id=$1',[user.id])).toBe(2);
  const code=otp.generate({timestamp:Date.now()-30000});
  await auditFailure('mfa_enrolment_confirmed',async()=>{
    expect((await api('/auth/mfa/enrol/confirm',{code},session)).status).toBe(500);
    expect((await sql.query("SELECT * FROM mfa_credential WHERE user_id=$1 AND state='active'",[user.id])).rows[0]).toEqual(old);
    expect(await count('mfa_backup_code','WHERE credential_id=$1',[old.id])).toBe(10);
    expect((await api('/me',undefined,another)).status).toBe(200);
    expect((await (await api('/me',undefined,session)).json()).session.assuranceLevel).toBe('mfa');
  });
  const r=await api('/auth/mfa/enrol/confirm',{code},session);expect(r.status).toBe(200);
  expect((await (await api('/me',undefined,session)).json()).session.restricted).toBe(true);
  expect((await api('/me',undefined,another)).status).toBe(401);
  expect(await count('mfa_credential','WHERE id=$1',[old.id])).toBe(0);
  expect((await api('/auth/mfa/verify',{backupCode:backupCodes[0]},session)).status).toBe(401);
  const upgraded=await rotatedMfa(await api('/auth/mfa/verify',{code:otp.generate()},session));
  await sql.query('UPDATE staff_assignment SET granted_at=clock_timestamp() WHERE "userId"=$1',[user.id]);
  expect((await createOrg(upgraded)).status).toBe(403);
  expect((await api('/admin/organisations/'+randomUUID()+'/verify',{note:'Local test evidence'},upgraded)).status).toBe(403);
});

it('rejects a timed-out pending enrolment without activating it or creating backup codes',async()=>{
  const {user,session}=await passwordStaff();
  const begin=await api('/auth/mfa/enrol/begin',{},session);expect(begin.status).toBe(200);
  const {URI}=await import('otpauth'),otp=URI.parse((await begin.json()).otpauthUri);
  await sql.query("UPDATE mfa_credential SET created_at=clock_timestamp()-interval '11 minutes' WHERE user_id=$1",[user.id]);
  expect((await api('/auth/mfa/enrol/confirm',{code:otp.generate()},session)).status).toBe(401);
  expect(await count('mfa_credential',"WHERE user_id=$1 AND state='active'",[user.id])).toBe(0);
  expect(await count('mfa_backup_code','WHERE credential_id=(SELECT id FROM mfa_credential WHERE user_id=$1)',[user.id])).toBe(0);
});

it('enforces release ownership, tenant joins, unique slugs, private relationship keys and immutable submitted snapshots',async()=>{
  const user=await verified();
  const org=(await sql.query("INSERT INTO organisation(name) VALUES ('Constraint fixture') RETURNING id")).rows[0].id;
  const other=(await sql.query("INSERT INTO organisation(name) VALUES ('Second fixture') RETURNING id")).rows[0].id;
  const insert='INSERT INTO "Release"(title,slug,"organisationId","updatedAt") VALUES ($1,$2,$3,now()) RETURNING id';
  const slug=randomUUID();
  const release=(await sql.query(insert,['Demo',slug,org])).rows[0].id;
  await expect(sql.query(insert,['Demo',slug,other])).rejects.toMatchObject({code:'23505'});
  await expect(sql.query(insert,['Demo',randomUUID(),null])).rejects.toMatchObject({code:'23502'});
  await expect(sql.query(insert,['Demo',randomUUID(),randomUUID()])).rejects.toMatchObject({code:'23503'});
  const bookmark='INSERT INTO "Bookmark"("userId","releaseId") VALUES ($1,$2)';
  await sql.query(bookmark,[user.id,release]);
  await expect(sql.query(bookmark,[user.id,release])).rejects.toMatchObject({code:'23505'});
  const follow='INSERT INTO "Follow"("userId","targetId","targetType") VALUES ($1,$2,$3)';
  await sql.query(follow,[user.id,org,'company']);
  await expect(sql.query(follow,[user.id,org,'company'])).rejects.toMatchObject({code:'23505'});
  const snapshot='INSERT INTO "ReleaseVersion"(number,snapshot,"submittedById","organisationId","releaseId") VALUES (1,$1,$2,$3,$4) RETURNING id';
  await expect(sql.query(snapshot,[{},user.id,other,release])).rejects.toMatchObject({code:'23503'});
  const version=(await sql.query(snapshot,[{},user.id,org,release])).rows[0].id;
  await expect(sql.query('UPDATE "ReleaseVersion" SET snapshot=$1 WHERE id=$2',[{},version])).rejects.toThrow(/immutable/);
  await expect(sql.query('DELETE FROM "ReleaseVersion" WHERE id=$1',[version])).rejects.toThrow(/immutable/);
});

it('requires recent administrator MFA, binds invitations to a verified recipient and audits role and status changes', async () => {
  const admin = await assuredStaff(), candidate = await verified(), unrelated = await verified();
  const invite = { email: candidate.email, role: 'editor' };
  expect((await api('/staff/invitations',invite,await login(unrelated))).status).toBe(403);
  const restricted = await api('/staff/invitations',invite,await login(admin.user));
  expect(restricted.status).toBe(403);
  expect((await restricted.json()).code).toBe('step_up_required');
  await sql.query('UPDATE auth_session SET "createdAt"=now()-interval \'12 minutes\', mfa_verified_at=now()-interval \'11 minutes\' WHERE "userId"=$1 AND restricted=false',[admin.user.id]);
  await sql.query('UPDATE staff_assignment SET granted_at=now()-interval \'1 hour\' WHERE "userId"=$1',[admin.user.id]);
  const stale = await api('/staff/invitations',invite,admin.session);
  expect((await stale.json()).code).toBe('step_up_required');
  for (const [method, path, body] of [
    ['PATCH','/staff/'+candidate.id+'/role',{role:'finance'}],
    ['PATCH','/staff/'+candidate.id+'/status',{status:'suspended'}],
    ['PATCH','/staff/'+candidate.id+'/status',{status:'active'}],
    ['POST','/staff/'+candidate.id+'/recovery',{action:'reset_mfa'}],
    ['PATCH','/admin/organisations/'+randomUUID()+'/verification',{status:'Pending',note:'Fixture'}],
  ]) {
    const denied=await api(path,body,admin.session,{method});
    expect(denied.status).toBe(403);
    expect((await denied.json()).code).toBe('step_up_required');
  }
  const {PermissionService}=await import('../dist/permissions/permission.service.js');
  const actor=await identity.resolve(admin.session.cookie.split('=')[1]);
  await expect(app.get(PermissionService).require(actor,'reader.export')).rejects.toThrow('Recent MFA required');
  const fresh = await rotatedMfa(await api('/auth/mfa/verify',{backupCode:admin.backupCodes[0]},admin.session));
  expect((await api('/staff/invitations',invite,fresh)).status).toBe(202);
  const token = tokenOf(mailbox.take(candidate.email,'staff_invite'));
  expect((await api('/staff/invitations/accept',{token},await login(unrelated))).status).toBe(400);
  const prior = await login(candidate);
  expect((await api('/staff/invitations/accept',{token},prior)).status).toBe(204);
  expect((await api('/me',undefined,prior)).status).toBe(401);
  const editor = await enrolAndAssure(await login(candidate));
  expect((await api('/staff/invitations',{email:unrelated.email,role:'administrator'},editor.session)).status).toBe(403);
  for (const role of ['finance','support','administrator']) {
    expect((await api('/staff/'+candidate.id+'/role',{role},fresh,{method:'PATCH'})).status).toBe(204);
  }
  for (const status of ['suspended','active']) {
    expect((await api('/staff/'+candidate.id+'/status',{status},fresh,{method:'PATCH'})).status).toBe(204);
  }
  const events = await sql.query('SELECT "oldValues","newValues" FROM audit_event WHERE actor=$1 AND object=$2 AND action IN (\'staff_granted\',\'staff_role_changed\',\'staff_status_changed\')',[admin.user.id,candidate.id]);
  expect(events.rowCount).toBe(6);
  expect(events.rows.every(e=>e.oldValues && e.newValues)).toBe(true);
});

it('requires a different Administrator for factor recovery and revokes all target sessions and factors',async()=>{
  const target=await assuredStaff(), admin=await assuredStaff();
  const route='/staff/'+target.user.id+'/recovery';
  expect((await api(route,{action:'reset_mfa'},target.session)).status).toBe(403);
  expect((await api(route,{action:'reset_mfa'},admin.session)).status).toBe(204);
  expect(await count('auth_session','WHERE "userId"=$1',[target.user.id])).toBe(0);
  expect(await count('mfa_credential','WHERE user_id=$1',[target.user.id])).toBe(0);
  expect((await api('/auth/login',{email:target.user.email,password:target.user.password})).status).toBe(401);
  const password=pass(), token=tokenOf(mailbox.take(target.user.email,'reset_password'));
  expect((await api('/auth/password-reset/confirm',{token,newPassword:password})).status).toBe(204);
  const session=await login({...target.user,password});
  expect((await api('/staff/invitations',{email:admin.user.email,role:'editor'},session)).status).toBe(403);
  expect(await count('audit_event',"WHERE actor=$1 AND object=$2 AND action='staff_mfa_reset'",[admin.user.id,target.user.id])).toBe(1);
});

it('stores each manual organisation decision and denies rejection without a reason', async()=>{
  const owner=await login(await verified()), admin=await assuredStaff();
  const org=await (await createOrg(owner)).json();
  expect((await requestOrgVerification(owner)).status).toBe(201);
  const route='/admin/organisations/'+org.id+'/verification';
  expect((await api(route,{status:'Rejected', note:'Evidence'},admin.session,{method:'PATCH'})).status).toBe(400);
  for(const status of ['Unverified','Pending','Rejected','Pending','Verified','Suspended']) {
    const body={status,note:'Synthetic evidence',...(status==='Rejected'?{reason:'Synthetic reason'}:{})};
    expect((await api(route,body,admin.session,{method:'PATCH'})).status).toBe(200);
    const row=(await sql.query('SELECT "verificationBy","verificationAt","verificationNote","rejectionReason" FROM organisation WHERE id=$1',[org.id])).rows[0];
    expect(row.verificationBy).toBe(admin.user.id);
    expect(row.verificationAt).toBeTruthy();
    expect(row.verificationNote).toBe(body.note);
    expect(row.rejectionReason).toBe(body.reason??null);
  }
  const history=await sql.query('SELECT "rejectionReason" FROM "OrganisationVerificationDecision" WHERE "organisationId"=$1',[org.id]);
  expect(history.rowCount).toBe(7); // Owner request followed by the six staff decisions.
  expect(history.rows.some(row=>row.rejectionReason==='Synthetic reason')).toBe(true);
});

it('routes verify, reset and invite messages into the private file outbox and denies anonymous HTTP reads',async()=>{
  const admin=await assuredStaff();
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'tpr-private-mail-'));
  const email=randomUUID()+'@example.invalid', password=pass();
  await app.close(); app=undefined;
  process.env.MAIL_TRANSPORT='local-outbox';
  process.env.TEST_OUTBOX_DIRECTORY=dir;
  try {
    app=await createApplication(); await app.listen(0,'127.0.0.1');
    base='http://127.0.0.1:'+app.getHttpServer().address().port;
    const messages=()=>fs.readdirSync(dir).map(f=>JSON.parse(fs.readFileSync(path.join(dir,f),'utf8')));
    expect((await api('/auth/register',{name:'Demo',email,password})).status).toBe(202);
    expect((await api('/auth/verify-email',{token:tokenOf(messages()[0])})).status).toBe(204);
    expect((await api('/auth/password-reset/request',{email})).status).toBe(202);
    expect((await api('/staff/invitations',{email,role:'support'},admin.session)).status).toBe(202);
    expect(messages().map(m=>m.purpose).sort()).toEqual(['reset_password','staff_invite','verify_email']);
    for(const url of ['/outbox','/.local/outbox/'+fs.readdirSync(dir)[0]]) {
      expect((await api(url)).status).toBe(404);
    }
  } finally {
    process.env.MAIL_TRANSPORT='test';
    delete process.env.TEST_OUTBOX_DIRECTORY;
    fs.rmSync(dir,{recursive:true,force:true});
  }
});
