const { Buffer, Blob } = require("node:buffer");
const { FormData } = globalThis;
const { beforeEach, afterEach } = require("@jest/globals");
const { fixture } = require("./public-fixture.cjs");
const { randomUUID, randomBytes, createHash } = require("node:crypto");
const fs = require("node:fs"),
  path = require("node:path");
let f, base, a, b, org, r;
const origin = "http://localhost:32179",
  password = randomBytes(24).toString("base64url");
async function call(route, method = "GET", body, actor = a, extra = {}) {
  return fetch(base + "/" + route, {
    method,
    headers: {
      Origin: origin,
      "Content-Type": "application/json",
      ...(actor ? { Cookie: actor.cookie, "X-CSRF-Token": actor.csrf } : {}),
      ...extra,
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}
async function json(route, method = "GET", body, actor = a, status = 200) {
  const res = await call(route, method, body, actor);
  expect(res.status).toBe(status);
  return res.json();
}
async function user() {
  const email = randomUUID() + "@example.invalid";
  await call(
    "auth/register",
    "POST",
    { name: "Share reader", email, password },
    null,
  );
  const m = fs
    .readdirSync(f.dir)
    .map((n) => JSON.parse(fs.readFileSync(path.join(f.dir, n), "utf8")))
    .find((m) => m.to === email && m.purpose === "verify_email");
  await call(
    "auth/verify-email",
    "POST",
    { token: new URL(m.url).hash.slice(1) },
    null,
  );
  const res = await call("auth/login", "POST", { email, password }, null),
    d = await res.json();
  return {
    id: (await f.db.query(`SELECT id FROM auth_user WHERE email=$1`, [email]))
      .rows[0].id,
    cookie: res.headers.get("set-cookie").split(";")[0],
    csrf: d.csrfToken,
  };
}
const route = (suffix = "") => "client/releases/" + r.id + "/shares" + suffix;
const make = (actor = a, hours = 72) =>
  json(route(), "POST", { hours }, actor, 201);
const read = (token, suffix = "") =>
  call("preview/" + token + suffix, "GET", undefined, null);
const digest = (s) => createHash("sha256").update(s).digest("hex");
const row = async (token) =>
  (
    await f.db.query(`SELECT * FROM "ReleaseShareLink" WHERE "tokenHash"=$1`, [
      digest(token),
    ])
  ).rows[0];
async function contributor() {
  await f.db.query(
    `INSERT INTO organisation_membership("organisationId","userId",role) VALUES($1,$2,'client_contributor')`,
    [org, b.id],
  );
}
beforeAll(async () => {
  f = await fixture(origin);
});
afterAll(async () => {
  if (!f) return;
  try {
    f.check();
  } finally {
    await f.close();
  }
});
beforeEach(async () => {
  base = await f.api(true, true);
  a = await user();
  b = await user();
  await json(
    "client/start",
    "POST",
    { name: "Share company", acceptTerms: true },
    a,
    201,
  );
  org = (
    await f.db.query(`SELECT id FROM organisation WHERE "createdBy"=$1`, [a.id])
  ).rows[0].id;
  r = await json("client/releases", "POST", {}, a, 201);
});
afterEach(async () => {
  if (f && base) await f.stopApi(base);
});
it("stores only a SHA-256 digest, offers the three database-clock expiries and never retrieves a token", async () => {
  const tokens = [];
  for (const hours of [24, 72, 168]) {
    const link = await make(a, hours);
    tokens.push(link.token);
    expect(link.token).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(Buffer.from(link.token, "base64url")).toHaveLength(32);
    const stored = await row(link.token);
    expect(stored.tokenHash).toBe(digest(link.token));
    expect((stored.expiresAt - stored.createdAt) / 3600000).toBeCloseTo(
      hours,
      4,
    );
  }
  expect(new Set(tokens).size).toBe(3);
  const listed = await json(route());
  expect(listed.active).toBe(3);
  expect(Object.keys(listed.items[0]).sort()).toEqual([
    "canRevoke",
    "createdAt",
    "creator",
    "expiresAt",
    "id",
    "lastAccessedAt",
    "status",
  ]);
  const tables = (
    await f.db.query(
      "SELECT tablename FROM pg_tables WHERE schemaname='public'",
    )
  ).rows;
  for (const { tablename } of tables) {
    const name = '"' + tablename.replaceAll('"', '""') + '"';
    for (const token of tokens)
      expect(
        (
          await f.db.query(
            `SELECT count(*)::int AS n FROM ${name} t WHERE to_jsonb(t)::text LIKE $1`,
            ["%" + token + "%"],
          )
        ).rows[0].n,
      ).toBe(0);
  }
  for (const token of tokens)
    expect(JSON.stringify(listed)).not.toContain(token);
});
it("serialises ten parallel creates to exactly three active links and rate limits the eleventh attempt", async () => {
  const responses = await Promise.all(
    Array.from({ length: 10 }, () => call(route(), "POST", {})),
  );
  expect(responses.map((x) => x.status).sort()).toEqual([
    201, 201, 201, 409, 409, 409, 409, 409, 409, 409,
  ]);
  expect((await json(route())).active).toBe(3);
  const denied = await call(route(), "POST", {});
  expect(denied.status).toBe(429);
  expect(Number(denied.headers.get("retry-after"))).toBeGreaterThan(0);
});
it("restricts Contributor revocation to own links, permits Owner any, and revokes on removal and leaving", async () => {
  await contributor();
  const owner = await make(),
    mine = await make(b);
  const ownerId = (await row(owner.token)).id,
    mineId = (await row(mine.token)).id;
  expect(
    (await call(route("/" + ownerId + "/revoke"), "POST", {}, b)).status,
  ).toBe(404);
  await json(route("/" + mineId + "/revoke"), "POST", {}, a, 201);
  expect((await row(mine.token)).revokedByUserId).toBe(a.id);
  const selfLink = await make(b),
    selfId = (await row(selfLink.token)).id;
  await json(route("/" + selfId + "/revoke"), "POST", {}, b, 201);
  await json(route("/" + mineId + "/revoke"), "POST", {}, b, 201);
  await json(route("/" + mineId + "/revoke"), "POST", {}, b, 201);
  const removed = await make(b);
  expect((await call("client/members/" + b.id, "DELETE", {})).status).toBe(204);
  expect((await row(removed.token)).revokedAt).not.toBeNull();
  await f.db.query(
    `UPDATE organisation_membership SET "revokedAt"=null WHERE "organisationId"=$1 AND "userId"=$2`,
    [org, b.id],
  );
  const left = await make(b);
  expect((await call("client/leave", "POST", {}, b)).status).toBe(204);
  expect((await row(left.token)).revokedAt).not.toBeNull();
  await json(route("/" + ownerId + "/revoke"), "POST", {}, a, 201);
  expect((await read(owner.token)).status).toBe(404);
  expect(
    (
      await f.db.query(
        `SELECT count(*)::int AS n FROM audit_event WHERE "organisationId"=$1 AND action='share_link_member_revoked'`,
        [org],
      )
    ).rows[0].n,
  ).toBe(2);
});
it("uses one identical failure body for all hidden states and reactivates eligible statuses", async () => {
  const { token } = await make();
  const missing = await (await read("bad")).text();
  for (const status of [
    "In Review",
    "Approved",
    "Scheduled",
    "Published",
    "Rejected",
    "Withdrawn/Unpublished",
  ]) {
    await f.db.query(
      `UPDATE "Release" SET status=$1,"publishedAt"=now() WHERE id=$2`,
      [status, r.id],
    );
    const response = await read(token);
    expect(response.status).toBe(404);
    expect(await response.text()).toBe(missing);
    const no = await call(route(), "POST", {});
    expect(no.status).toBe(409);
    expect((await no.json()).code).toBe("share_not_eligible");
  }
  for (const status of [
    "Draft",
    "Submitted",
    "Changes Requested",
    "Resubmitted",
  ]) {
    await f.db.query(`UPDATE "Release" SET status=$1 WHERE id=$2`, [
      status,
      r.id,
    ]);
    expect((await read(token)).status).toBe(200);
  }
  await f.db.query(
    `UPDATE organisation SET "verificationStatus"='suspended' WHERE id=$1`,
    [org],
  );
  expect(await (await read(token)).text()).toBe(missing);
  await f.db.query(
    `UPDATE organisation SET "verificationStatus"='unverified' WHERE id=$1`,
    [org],
  );
  await f.db.query(
    `UPDATE "ReleaseShareLink" SET "expiresAt"=clock_timestamp()-interval '1 second' WHERE "tokenHash"=$1`,
    [digest(token)],
  );
  expect(await (await read(token)).text()).toBe(missing);
  await f.db.query(`UPDATE "Release" SET status='Draft' WHERE id=$1`, [r.id]);
  await f.db.query(`DELETE FROM "Release" WHERE id=$1`, [r.id]);
  expect(await (await read(token)).text()).toBe(missing);
  expect(await (await read(randomBytes(32).toString("base64url"))).text()).toBe(
    missing,
  );
});
it("whitelists current rendering fields, throttles last-opened updates and excludes private releases from public discovery", async () => {
  const { token } = await make();
  await f.db.query(
    `UPDATE "Release" SET title=$1,body=$2,boilerplate=$3,"seoTitle"=$3 WHERE id=$4`,
    ["Current share title", "Current share body", "PRIVATE SENTINEL", r.id],
  );
  const response = await read(token),
    data = await response.json();
  expect(response.status).toBe(200);
  expect(Object.keys(data).sort()).toEqual([
    "body",
    "byline",
    "company",
    "location",
    "media",
    "summary",
    "title",
  ]);
  expect(data.title).toBe("Current share title");
  expect(JSON.stringify(data)).not.toContain("PRIVATE SENTINEL");
  expect(response.headers.get("cache-control")).toBe("no-store");
  expect(response.headers.get("x-robots-tag")).toBe("noindex, nofollow");
  expect(response.headers.get("referrer-policy")).toBe("no-referrer");
  const first = (await row(token)).lastAccessedAt;
  await read(token);
  expect((await row(token)).lastAccessedAt).toEqual(first);
  await f.db.query(
    `UPDATE "ReleaseShareLink" SET "lastAccessedAt"=clock_timestamp()-interval '2 minutes' WHERE "tokenHash"=$1`,
    [digest(token)],
  );
  await read(token);
  expect((await row(token)).lastAccessedAt.getTime()).toBeGreaterThan(
    first.getTime() - 1000,
  );
  for (const status of [
    "Draft",
    "Submitted",
    "Changes Requested",
    "Resubmitted",
  ]) {
    await f.db.query(`UPDATE "Release" SET status=$1 WHERE id=$2`, [
      status,
      r.id,
    ]);
    expect((await call("public/releases/" + r.slug)).status).toBe(404);
    for (const path of [
      "releases?limit=50",
      "featured",
      "releases/" + r.slug + "/related",
      "newsrooms",
      "industries",
      "locations",
    ]) {
      const resp = await call("public/" + path);
      const text = await resp.text();
      expect(text).not.toContain("Current share title");
      expect(text).not.toContain(token);
    }
  }
});
it("serves only current own-release image variants without updating lastAccessedAt", async () => {
  const sharp = require("sharp");
  const png = await sharp({
    create: { width: 640, height: 400, channels: 3, background: "navy" },
  })
    .png()
    .toBuffer();
  const form = new FormData();
  form.append("file", new Blob([png]), "sample.png");
  form.append("rights", "true");
  form.append("revision", "0");
  const upload = await fetch(base + "/client/releases/" + r.id + "/media", {
    method: "POST",
    headers: { Origin: origin, Cookie: a.cookie, "X-CSRF-Token": a.csrf },
    body: form,
  });
  expect(upload.status).toBe(201);
  const media = await upload.json();
  const asset = (
    await f.db.query(`SELECT "publicId" FROM "MediaAsset" WHERE id=$1`, [
      media.images[0].id,
    ])
  ).rows[0];
  const { token } = await make();
  for (const variant of ["thumb", "hero", "social"]) {
    const res = await read(token, "/media/" + asset.publicId + "/" + variant);
    expect(res.status).toBe(200);
    for (const [key, value] of Object.entries({
      "cache-control": "no-store",
      "x-robots-tag": "noindex, nofollow",
      "referrer-policy": "no-referrer",
      "x-content-type-options": "nosniff",
      "content-security-policy": "default-src 'none'; sandbox",
      "content-type": "image/webp",
      "content-disposition": 'inline; filename="image.webp"',
    }))
      expect(res.headers.get(key)).toBe(value);
  }
  expect((await row(token)).lastAccessedAt).toBeNull();
  const other = (
    await f.db.query(
      `SELECT "publicId" FROM "MediaAsset" WHERE "organisationId"<>$1 LIMIT 1`,
      [org],
    )
  ).rows[0].publicId;
  const missing = await (await read("bad")).text();
  for (const ref of [other, "1", randomBytes(24).toString("base64url")])
    expect(await (await read(token, "/media/" + ref + "/hero")).text()).toBe(
      missing,
    );
  expect(
    await (await read(token, "/media/" + asset.publicId + "/logo")).text(),
  ).toBe(missing);
  const otherDraft = await json("client/releases", "POST", {}, a, 201);
  await f.db.query(
    `UPDATE "ReleaseMedia" SET "releaseId"=$1 WHERE "releaseId"=$2`,
    [otherDraft.id, r.id],
  );
  expect(
    await (await read(token, "/media/" + asset.publicId + "/hero")).text(),
  ).toBe(missing);
});
it("rejects cross-organisation hints, CSRF-less writes and token credentials on other routes", async () => {
  await json(
    "client/start",
    "POST",
    { name: "Other company", acceptTerms: true },
    b,
    201,
  );
  const { token } = await make(),
    id = (await row(token)).id;
  for (const [suffix, method, body] of [
    ["", "GET"],
    ["", "POST", {}],
    ["/" + id + "/revoke", "POST", {}],
  ])
    expect((await call(route(suffix), method, body, b)).status).toBe(404);
  expect((await call(route() + "?organisationId=" + org)).status).toBe(404);
  expect((await call(route(), "POST", { organisationId: org })).status).toBe(
    404,
  );
  expect(
    (await call(route(), "GET", undefined, a, { "x-organisation-id": org }))
      .status,
  ).toBe(404);
  expect(
    (await call(route(), "POST", {}, { cookie: a.cookie, csrf: "invalid" }))
      .status,
  ).toBe(403);
  for (const extra of [
    { Authorization: "Bearer " + token },
    { "x-preview-token": token },
    { Cookie: a.cookie.split("=")[0] + "=" + token },
  ]) {
    expect((await call("me", "GET", undefined, null, extra)).status).toBe(401);
    expect(
      (await call("client/releases", "POST", {}, null, extra)).status,
    ).not.toBe(201);
  }
  expect((await call("me?token=" + token, "GET", undefined, null)).status).toBe(
    401,
  );
  expect((await read(token + "?token=" + token)).status).toBe(404);
});
it("enforces per-client 429 without logging tokens, digests, private data or creating mail/notifications", async () => {
  const before = (
      await f.db.query(`SELECT count(*)::int AS n FROM "Notification"`)
    ).rows[0].n,
    mailBefore = fs.readdirSync(f.dir).length;
  const { token } = await make();
  for (let i = 0; i < 30; i++)
    expect(
      (
        await call("preview/" + token, "GET", undefined, null, {
          "x-preview-client-address": "203.0.113.1",
        })
      ).status,
    ).toBe(200);
  const limited = await call("PREVIEW/" + token, "GET", undefined, null, {
    "x-preview-client-address": "203.0.113.1",
  });
  expect(limited.status).toBe(429);
  expect(Number(limited.headers.get("retry-after"))).toBeGreaterThan(0);
  expect(await limited.text()).not.toContain(token);
  expect(
    (
      await call("preview/" + token, "GET", undefined, null, {
        "x-preview-client-address": "203.0.113.2",
      })
    ).status,
  ).toBe(200);
  const audits = (
    await f.db.query(
      `SELECT to_jsonb(a)::text AS data FROM audit_event a WHERE "organisationId"=$1`,
      [org],
    )
  ).rows
    .map((x) => x.data)
    .join("");
  expect(audits).not.toContain(token);
  expect(audits).not.toContain(digest(token));
  expect(f.logs(base)).not.toContain(token);
  expect(f.logs(base)).not.toContain(digest(token));
  expect(fs.readdirSync(f.dir)).toHaveLength(mailBefore);
  expect(
    (await f.db.query(`SELECT count(*)::int AS n FROM "Notification"`)).rows[0]
      .n,
  ).toBe(before);
});
it("blocks Reader-only, staff-only, unverified, suspended-user and suspended-organisation actors", async () => {
  expect((await call(route(), "GET", undefined, b)).status).toBe(404);
  await f.db.query(
    `INSERT INTO staff_assignment("userId",role,granted_by) VALUES($1,'editor',$2)`,
    [b.id, a.id],
  );
  expect((await call(route(), "GET", undefined, b)).status).toBe(403);

  await f.db.query(`UPDATE auth_user SET "emailVerifiedAt"=null WHERE id=$1`, [
    a.id,
  ]);
  expect((await call(route())).status).toBe(401);
  await f.db.query(
    `UPDATE auth_user SET "emailVerifiedAt"=now(),status='suspended' WHERE id=$1`,
    [a.id],
  );
  expect((await call(route())).status).toBe(401);
  await f.db.query(`UPDATE auth_user SET status='active' WHERE id=$1`, [a.id]);
  await f.db.query(
    `UPDATE organisation SET "verificationStatus"='suspended' WHERE id=$1`,
    [org],
  );
  expect((await call(route(), "POST", {})).status).toBe(403);
});
