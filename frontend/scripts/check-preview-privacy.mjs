import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { createServer, request } from "node:http";
import { randomBytes, createHash } from "node:crypto";
import { setTimeout as delay } from "node:timers/promises";
import fixtures from "../../backend/test/public-fixture.cjs";
const listener = createServer();
listener.listen(0, "127.0.0.1");
await once(listener, "listening");
const port = listener.address().port;
await new Promise((resolve) => listener.close(resolve));
const origin = "http://127.0.0.1:" + port,
  f = await fixtures.fixture(origin);
let child,
  logs = "";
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
      "server.mjs",
      ...(process.argv.includes("--dev") ? ["--dev"] : []),
      "--hostname",
      "127.0.0.1",
      "--port",
      String(port),
    ],
    {
      cwd: process.cwd(),
      env: {
        ...process.env,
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
  function get(path, peer = "127.0.0.2", headers = {}) {
    return new Promise((resolve, reject) => {
      const req = request(
        origin + path,
        { localAddress: peer, headers },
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
      req.end();
    });
  }
  const good = await get("/preview/" + token);
  assert.equal(good.status, 200);
  assert.match(good.body, /Preview - not published/);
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
    "PASS: real socket clients isolated; spoofing ignored; SSR headers/body; token/hash absent from captured Next/backend logs, audit and plaintext database rows.",
  );
} finally {
  if (child && child.exitCode === null && child.signalCode === null) {
    const closed = once(child, "close");
    child.kill();
    await closed;
  }
  await f.close();
}
