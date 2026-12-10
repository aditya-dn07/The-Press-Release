const { spawn, execFileSync } = require('node:child_process');
const { once } = require('node:events');
const { randomUUID, randomBytes } = require('node:crypto');
const { createServer } = require('node:net');
const { setTimeout: delay } = require('node:timers/promises');
const { Client } = require('pg');
require('dotenv').config({ quiet: true });

const origin = 'http://localhost:3000';

async function unusedPort() {
  const server = createServer();
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const port = server.address().port;
  await new Promise(resolve => server.close(resolve));
  return port;
}

async function withApi(databaseUrl, run, redisUrl = process.env.REDIS_URL) {
  const port = await unusedPort();
  const base = 'http://127.0.0.1:' + port;
  const child = spawn(process.execPath, ['dist/main.js'], {
    env: { ...process.env, REDIS_URL: redisUrl, NODE_ENV: 'test', AUTH_SECRET: randomUUID() + randomUUID(), MFA_ENCRYPTION_KEY:randomBytes(32).toString('base64url'), MAIL_TRANSPORT: 'test', COOKIE_SECURE: 'false', PORT: String(port), FRONTEND_URL: origin, DATABASE_URL: databaseUrl },
    stdio: 'ignore',
  });
  const stopped = once(child, 'exit');
  try {
    for (let attempt = 0; attempt < 100; attempt++) {
      if (child.exitCode !== null) throw new Error('Built API exited before accepting requests');
      if ((await fetch(base + '/health').catch(() => null))?.ok) {
        await run(base);
        return;
      }
      await delay(100);
    }
    throw new Error('Built API failed to start');
  } finally {
    if (child.exitCode === null) child.kill();
    await stopped;
  }
}

async function checkHealth(base, path, code, status) {
  const res = await fetch(base + path);
  expect(res.status).toBe(code);
  expect(res.headers.get('cache-control')).toBe('no-store');
  expect(res.headers.has('x-powered-by')).toBe(false);
  expect(await res.json()).toEqual({ status });
}

it('keeps liveness independent of an unreachable database and restricts browser CORS', async () => {
  const deadPort = await unusedPort();
  await withApi('postgresql://127.0.0.1:' + deadPort + '/unreachable', async base => {
    await checkHealth(base, '/health', 200, 'ok');
    await checkHealth(base, '/health/ready', 503, 'degraded');
    for (const candidate of [origin, 'http://denied.invalid']) {
      const res = await fetch(base + '/health', { method: 'OPTIONS', headers: {
        Origin: candidate, 'Access-Control-Request-Method': 'GET',
      } });
      if (candidate === origin) {
        expect(res.headers.get('access-control-allow-origin')).toBe(origin);
        expect(res.headers.get('access-control-allow-credentials')).toBe('true');
      } else {
        expect(res.headers.has('access-control-allow-origin')).toBe(false);
      }
    }
  });
});

it('migrates an empty disposable database, preserves identities and edits on reseed, and reports ready', async () => {
  const url = new URL(process.env.DATABASE_URL);
  if (!['postgres:', 'postgresql:'].includes(url.protocol) || url.hostname !== '127.0.0.1'
      || !((url.port === '55432' && url.pathname === '/press_release') || (url.port && url.pathname === '/identity_core_test')) || url.search || url.hash) {
    throw new Error('Integration tests require the local Compose database at 127.0.0.1:55432/press_release');
  }
  const admin = new Client({ connectionString: url.href, connectionTimeoutMillis: 2000 });
  await admin.connect();
  const database = 'test_' + randomUUID().replaceAll('-', '');
  let created = false;
  try {
    await admin.query('CREATE DATABASE ' + database);
    created = true;
    url.pathname = '/' + database;
    const env = { ...process.env, DATABASE_URL: url.href };
    function run(args) {
      return execFileSync(process.execPath, args, { env, encoding: 'utf8', timeout: 30000 });
    }
    const migrate = () => run(['node_modules/prisma/build/index.js', 'migrate', 'deploy']);
    migrate();
    expect(migrate()).toMatch(/no pending migrations/i);
    const db = new Client({ connectionString: url.href });
    await db.connect();
    try {
      const seed = () => run(['dist/seed.js']);
      seed();
      const readRegions = () => db.query('SELECT id, country, slug, name FROM "Region" ORDER BY slug');
      const readIndustries = () => db.query('SELECT id, slug, name FROM "Industry" ORDER BY slug');
      expect((await readRegions()).rows).toHaveLength(16);
      expect((await readRegions()).rows.every(row => row.country === 'NZ')).toBe(true);
      const initialIndustries = (await readIndustries()).rows;
      expect(initialIndustries).toHaveLength(2);
      expect(initialIndustries.every(row => row.slug.startsWith('placeholder-') && row.name.startsWith('[Placeholder]'))).toBe(true);
      await db.query('UPDATE "Region" SET name=$1 WHERE slug=$2', ['Edited region', 'auckland']);
      await db.query('UPDATE "Industry" SET name=$1 WHERE slug=$2', ['Edited industry', initialIndustries[0].slug]);
      const regions = (await readRegions()).rows;
      const industries = (await readIndustries()).rows;
      seed();
      expect((await readRegions()).rows).toEqual(regions);
      expect((await readIndustries()).rows).toEqual(industries);
      run(['dist/seed-demo.js']);
      const demoRows = () => db.query('SELECT id, slug, status FROM "Release" WHERE "isDemo" ORDER BY slug');
      const examples = (await demoRows()).rows;
      expect(examples).toHaveLength(2);
      run(['dist/seed-demo.js']);
      expect((await demoRows()).rows).toEqual(examples);
      expect(examples.every(row => row.status === 'Draft')).toBe(true);
      expect((await db.query('SELECT id FROM "City"')).rowCount).toBe(5);
      // The break-glass CLI must work only for the last active Administrator of this disposable DB.
      const fs = require('node:fs'), path = require('node:path'), os = require('node:os');
      const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tpr-operator-'));
      try {
        const target = randomUUID(), peer = randomUUID();
        for (const id of [target,peer]) {
          await db.query('INSERT INTO auth_user(id,name,email,"emailVerifiedAt") VALUES ($1,$2,$3,now())',[id,'Fixture',id+'@example.invalid']);
          await db.query('INSERT INTO staff_assignment ("userId",role) VALUES ($1,$2)',[id,'administrator']);
          await db.query('INSERT INTO credential ("userId","passwordHash") VALUES ($1,$2)',[id,'unused fixture']);
        }
        const cli = () => execFileSync(process.execPath,['dist/staff/break-glass.js',target,'Named tester','Local recovery test'],{
          env:{...env,NODE_ENV:'test',FRONTEND_URL:origin,PORT:'3100',COOKIE_SECURE:'false',MAIL_TRANSPORT:'local-outbox',
            AUTH_SECRET:randomBytes(48).toString('base64url'), MFA_ENCRYPTION_KEY:randomBytes(32).toString('base64url'), TEST_OUTBOX_DIRECTORY:dir},
          encoding:'utf8',stdio:'pipe',timeout:15000});
        expect(cli).toThrow();
        await db.query('UPDATE staff_assignment SET revoked_at=now() WHERE "userId"=$1',[peer]);
        expect(cli()).toContain('Recovery recorded');
        const event=await db.query("SELECT operator,object FROM audit_event WHERE action='last_admin_break_glass'");
        expect(event.rows[0].object).toBe(target);
        expect(event.rows[0].operator).toContain('Named tester');
        expect(fs.readdirSync(dir)).toHaveLength(1);
      } finally { fs.rmSync(dir,{recursive:true,force:true}); }
      await withApi(url.href, async base => {
        await checkHealth(base, '/health', 200, 'ok');
        await checkHealth(base, '/health/ready', 200, 'ok');
      });
      await withApi(url.href, async base => {
        await checkHealth(base, '/health', 200, 'ok');
        await checkHealth(base, '/health/ready', 503, 'degraded');
      }, 'redis://127.0.0.1:'+await unusedPort());
    } finally {
      await db.end();
    }
  } finally {
    try {
      if (created) await admin.query('DROP DATABASE ' + database);
    } finally {
      await admin.end();
    }
  }
});
