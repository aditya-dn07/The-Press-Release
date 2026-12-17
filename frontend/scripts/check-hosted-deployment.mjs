import assert from "node:assert/strict";
import {readdir,readFile} from "node:fs/promises";
import {join} from "node:path";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { createServer, request } from "node:http";
import { randomBytes, createHash, createHmac } from "node:crypto";
import { createRequire } from "node:module";
const { Redis } = createRequire(import.meta.url)("../../backend/node_modules/ioredis");
import { setTimeout as delay } from "node:timers/promises";
import fixtures from "../../backend/test/public-fixture.cjs";
const listener = createServer();
listener.listen(0, "127.0.0.1");
await once(listener, "listening");
const port = listener.address().port;
// Simulated Vercel address headers; real hosted edge/logging validation remains separate.
// NextURL canonicalizes loopback IPs to localhost; use that host with real IPv4 socket clients.
await new Promise((resolve) => listener.close(resolve));
const origin = "http://localhost:" + port;
const gateway = randomBytes(32).toString("base64url");
const previousGateway = process.env.GATEWAY_SECRET;
process.env.GATEWAY_SECRET = gateway;
const f = await fixtures.fixture(origin);
if (previousGateway === undefined) delete process.env.GATEWAY_SECRET;
else process.env.GATEWAY_SECRET = previousGateway;
let child, logs = "";
try {
  const base = await f.api(true, true),
    raw = Buffer.concat([
      Buffer.from("LOCAL-SHARE-CANARY"),
      randomBytes(14),
    ]).subarray(0, 32),
    token = raw.toString("base64url"),
    hash = createHash("sha256").update(token).digest("hex");
  const r = (
    await f.db.query(
      `SELECT r.id,r."organisationId",v."submittedById" FROM "Release" r CROSS JOIN "ReleaseVersion" v WHERE r.status='Draft' LIMIT 1`,
    )
  ).rows[0];
  assert(r);
  await f.db.query(
    `INSERT INTO "ReleaseShareLink"("releaseId","organisationId","createdByUserId","tokenHash","expiresAt") VALUES($1,$2,$3,$4,clock_timestamp()+interval '72 hours')`,
    [r.id, r.organisationId, r.submittedById, hash],
  );
  child = spawn(
    process.execPath,
    [
      "node_modules/next/dist/bin/next",
      "start",
      "--hostname",
      "127.0.0.1",
      "--port",
      String(port),
    ],
    {
      cwd: process.cwd(),
      env: {
        ...process.env,
        VERCEL: "1",
        GATEWAY_SECRET: gateway,
        PUBLIC_API_BASE_URL: base,
        SITE_URL: origin,
        NEXT_TELEMETRY_DISABLED: "1",
      },
      stdio: "pipe",
      windowsHide: true,
    },
  );
  for (const stream of [child.stdout, child.stderr])
    stream.on("data", (chunk) => {
      logs += chunk.toString();
    });
  for (let i = 0; i < 100; i++) {
    if (child.exitCode !== null) throw Error("Entry server exited");
    if ((await fetch(origin + "/robots.txt").catch(() => null))?.ok) break;
    await delay(100);
  }
  function get(path, peer = "127.0.0.2", headers = {}, payload, method = "GET") {
    return new Promise((resolve, reject) => {
      const req = request(
        origin + path,
        { localAddress: peer, family: 4, method, headers: { ...(payload ? {"content-type":"application/json",origin} : {}), ...headers, "x-vercel-forwarded-for": peer } },
        (res) => {
          let body = "";
          res.on("data", (b) => {
            body += b;
          });
          res.on("end", () =>
            resolve({ status: res.statusCode, headers: res.headers, body }),
          );
        },
      );
      req.on("error", reject);
      req.end(payload ? JSON.stringify(payload) : undefined);
    });
  }
  assert.equal((await get('/api/health/ready')).status, 200);
  assert.equal((await get('/')).status, 200);
  assert.equal((await get('/api/me')).status, 401);
  const email='hosted-'+randomBytes(8).toString('hex')+'@example.invalid', password=randomBytes(24).toString('base64url');
  assert.equal((await get('/api/auth/register','127.0.0.7',{}, {email,name:'Hosted fixture',password},'POST')).status,202);
  const mails=await Promise.all((await readdir(f.dir)).filter(n=>n.endsWith('.json')).map(async n=>JSON.parse(await readFile(join(f.dir,n),'utf8'))));
  const verification=mails.find(m=>m.to===email&&m.purpose==='verify_email');assert(verification);
  assert.equal((await get('/api/auth/verify-email','127.0.0.7',{}, {token:new URL(verification.url).hash.slice(1)},'POST')).status,204);
  const login=await get('/api/auth/login','127.0.0.7',{}, {email,password},'POST');assert.equal(login.status,200);
  assert.equal((await get('/api/auth/staff-login','127.0.0.7',{}, {email,password},'POST')).status,401);
  const cookie=login.headers['set-cookie'][0].split(';')[0], csrf=JSON.parse(login.body).csrfToken;
  const account=await get('/api/me','127.0.0.7',{cookie,'x-tpr-client-address':'203.0.113.99','x-tpr-client-signature':'0'.repeat(64)});
  assert.equal(account.status,200);assert.equal(JSON.parse(account.body).email,email);
  assert.equal((await get('/publisher/start','127.0.0.7',{cookie})).status,200);
  assert.equal((await get('/api/auth/logout','127.0.0.7',{cookie,'x-csrf-token':csrf},{},'POST')).status,204);

  const sign = (path, ip='127.0.0.9') => {
    const stamp=String(Date.now());
    return {'x-tpr-client-address':ip,'x-tpr-client-time':stamp,
      'x-tpr-client-signature':createHmac('sha256',Buffer.from(gateway,'base64url')).update([ip,stamp,'GET',path].join(String.fromCharCode(10))).digest('hex')};
  };
  const issuePath='/preview/'+token+'/ticket';
  assert.equal((await fetch(base+issuePath)).status,404);
  const ticketResponse=await fetch(base+issuePath,{headers:sign(issuePath)});
  assert.equal(ticketResponse.status,200);
  const issued=await ticketResponse.json();
  assert.match(issued.ticket,/^[A-Za-z0-9_-]{43}$/);
  const scope=createHash('sha256').update('127.0.0.1:55432/'+f.db.connectionParameters.database).digest('hex').slice(0,16);
  const key='tpr-preview:'+scope+':'+createHash('sha256').update(issued.ticket).digest('hex');
  const redis=new Redis('redis://127.0.0.1:56379',{maxRetriesPerRequest:0,retryStrategy:()=>null});
  redis.on('error',()=>undefined);
  try{
    const sealed=await redis.get(key);
    assert(sealed && !sealed.includes(token));
    const ttl=await redis.ttl(key);assert(ttl>0&&ttl<=30);
    const takePath='/internal/preview-ticket/'+issued.ticket;
    assert.equal((await fetch(base+takePath)).status,404);
    assert.equal((await fetch(base+takePath,{headers:sign(takePath)})).status,200);
    assert.equal((await fetch(base+takePath,{headers:sign(takePath)})).status,404);
    assert.equal(await redis.get(key),null);
  }finally{redis.disconnect();}
  const good = await get("/preview/" + token);
  assert.equal(good.status, 200);
  assert.match(good.body, /Preview - not published/);
  assert(!good.body.includes(token), "Raw capability must not be serialized into native Next HTML");
  assert.equal(good.headers["cache-control"], "no-store");
  assert.equal(good.headers["referrer-policy"], "no-referrer");
  assert.equal(good.headers["x-robots-tag"], "noindex, nofollow");
  const missing = await get("/preview/not-a-token", "127.0.0.3");
  assert.equal(missing.status, 404);
  assert(!missing.body.includes(token));
  for (const path of [
    "/PREVIEW/" + token,
    "/preview/" + token + "/extra",
    "/api/preview/" + token + "/media/invalid/hero/extra",
    "/API/PREVIEW/" + token + "/media/invalid/hero",
  ]) {
    const failed = await get(path, "127.0.0.3");
    assert.equal(failed.status, 404);
    assert.equal(failed.body, missing.body);
    assert(!failed.body.includes(token));
  }
  for (let i = 1; i < 30; i++)
    assert.equal((await get("/preview/" + token)).status, 200);
  const limited = await get("/preview/" + token);
  assert.equal(limited.status, 429);
  assert(Number(limited.headers["retry-after"]) > 0);
  assert.equal((await get("/preview/" + token, "127.0.0.3")).status, 200);
  assert.equal(
    (
      await get("/preview/" + token, "127.0.0.2", {
        "x-preview-client-address": "203.0.113.99",
        "x-forwarded-for": "203.0.113.99",
      })
    ).status,
    429,
  );
  const audit = (
    await f.db.query("SELECT to_jsonb(a)::text AS value FROM audit_event a")
  ).rows
    .map((r) => r.value)
    .join("");
  assert(!audit.includes(token) && !audit.includes(hash));
  for (const { tablename } of (
    await f.db.query(
      "SELECT tablename FROM pg_tables WHERE schemaname='public'",
    )
  ).rows) {
    const table = '"' + tablename.replaceAll('"', '""') + '"';
    assert.equal(
      (
        await f.db.query(
          "SELECT count(*)::int AS n FROM " +
            table +
            " t WHERE to_jsonb(t)::text LIKE $1",
          ["%" + token + "%"],
        )
      ).rows[0].n,
      0,
    );
  }
  await f.stopApi(base);
  const stopped = once(child, "close");
  child.kill();
  await stopped;
  for (const value of [logs, f.logs(base)])
    assert(!value.includes(token) && !value.includes(hash));
  f.check();
  console.info(
    "PASS: native Next with simulated Vercel headers; BFF health/auth; encrypted single-use Redis ticket; separate quotas; spoof rejection; SSR privacy; no raw capability in HTML, captured logs, audit or plaintext PostgreSQL rows.",
  );
} finally {
  if (child && child.exitCode === null && child.signalCode === null) {
    const closed = once(child, "close");
    child.kill();
    await closed;
  }
  await f.close();
}
