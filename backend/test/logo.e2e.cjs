const { fixture } = require("./public-fixture.cjs");
const { randomUUID, randomBytes } = require("node:crypto");
const { Buffer, Blob } = require("node:buffer");
const { FormData } = globalThis;
const sharp = require("sharp"),
  fs = require("node:fs"),
  path = require("node:path");
const origin = "http://localhost:32179",
  password = randomBytes(24).toString("base64url");
let f, a, org, bytes;
async function call(route, method = "GET", body, actor = a, headers = {}) {
  return fetch(f.base + "/" + route, {
    method,
    headers: {
      Origin: origin,
      ...(actor ? { Cookie: actor.cookie, "X-CSRF-Token": actor.csrf } : {}),
      ...(body instanceof FormData
        ? {}
        : { "Content-Type": "application/json" }),
      ...headers,
    },
    body:
      body === undefined
        ? undefined
        : body instanceof FormData
          ? body
          : JSON.stringify(body),
  });
}
async function user() {
  const email = randomUUID() + "@example.invalid";
  expect(
    (
      await call(
        "auth/register",
        "POST",
        { name: "Logo tester", email, password },
        null,
      )
    ).status,
  ).toBe(202);
  const mail = fs
    .readdirSync(f.dir)
    .map((n) => JSON.parse(fs.readFileSync(path.join(f.dir, n), "utf8")))
    .find((m) => m.to === email && m.purpose === "verify_email");
  await call(
    "auth/verify-email",
    "POST",
    { token: new URL(mail.url).hash.slice(1) },
    null,
  );
  const res = await call("auth/login", "POST", { email, password }, null);
  expect(res.status).toBe(200);
  return {
    cookie: res.headers.get("set-cookie").split(";")[0],
    csrf: (await res.json()).csrfToken,
    id: (await f.db.query("SELECT id FROM auth_user WHERE email=$1", [email]))
      .rows[0].id,
  };
}
function form(rights = "true") {
  const body = new FormData();
  body.append("file", new Blob([bytes]), "../../ignored-logo.svg");
  body.append("rights", rights);
  return body;
}
beforeAll(async () => {
  f = await fixture(origin);
  a = await user();
  expect(
    (
      await call("client/start", "POST", {
        name: "Logo <script>fixture</script>",
        acceptTerms: true,
      })
    ).status,
  ).toBe(201);
  org = (
    await f.db.query('SELECT * FROM organisation WHERE "createdBy"=$1', [a.id])
  ).rows[0];
  bytes = await sharp({
    create: {
      width: 256,
      height: 256,
      channels: 4,
      background: { r: 20, g: 80, b: 120, alpha: 0.5 },
    },
  })
    .png()
    .toBuffer();
});
afterAll(async () => {
  if (f) {
    try {
      f.check();
    } finally {
      await f.close();
    }
  }
});
it("requires rights and Owner authority, rejects foreign tenant hints, and never trusts filenames", async () => {
  expect((await call("client/logo", "POST", form("false"))).status).toBe(400);
  const b = await user();
  await f.db.query(
    'INSERT INTO organisation_membership("organisationId","userId",role) VALUES ($1,$2,\'client_contributor\')',
    [org.id, b.id],
  );
  expect((await call("client/logo", "POST", form(), b)).status).toBe(403);
  expect((await call("client/logo", "DELETE", {}, b)).status).toBe(403);
  expect((await call("client/logo?organisationId=" + org.id)).status).toBe(404);
  expect(
    (
      await call("client/logo", "POST", form(), a, {
        "x-organisation-id": randomUUID(),
      })
    ).status,
  ).toBe(404);
  expect((await call("client/logo/" + randomUUID())).status).toBe(404);
  expect(
    (await call("client/logo", "POST", form(), a, { "X-CSRF-Token": "" }))
      .status,
  ).toBe(403);
  const uploaded = await call("client/logo", "POST", form());
  expect(uploaded.status).toBe(201);
  const state = await uploaded.json();
  expect(state.logo.width).toBe(256);
  expect(state.logo.height).toBe(256);
  const privateFile = await call("client/media/" + state.logo.id + "/logo");
  expect(privateFile.status).toBe(200);
  expect(privateFile.headers.get("cache-control")).toBe("private, no-store");
  expect(
    (await sharp(Buffer.from(await privateFile.arrayBuffer())).metadata())
      .hasAlpha,
  ).toBe(true);
  const stranger = await user();
  expect(
    (
      await call(
        "client/start",
        "POST",
        { name: "Another logo tenant", acceptTerms: true },
        stranger,
      )
    ).status,
  ).toBe(201);
  expect(
    (
      await call(
        "client/media/" + state.logo.id + "/logo",
        "GET",
        undefined,
        stranger,
      )
    ).status,
  ).toBe(404);
});
it("makes logos public only for eligible newsrooms, including identical 404 after suspension or deactivation", async () => {
  const current = await (await call("client/logo")).json(),
    asset = (
      await f.db.query('SELECT * FROM "MediaAsset" WHERE id=$1', [
        current.logo.id,
      ])
    ).rows[0];
  const url = f.base + "/public/media/" + asset.publicId + "/logo";
  let missing;
  for (const [status, active, expected] of [
    ["unverified", false, 404],
    ["verified", false, 404],
    ["pending_verification", true, 404],
    ["denied", true, 404],
    ["suspended", true, 404],
    ["verified", true, 200],
  ]) {
    await f.db.query(
      'UPDATE organisation SET "verificationStatus"=$1,"newsroomActive"=$2 WHERE id=$3',
      [status, active, org.id],
    );
    const image = await fetch(url);
    expect(image.status).toBe(expected);
    if (expected === 404) {
      const body = await image.text();
      missing ??= body;
      expect(body).toBe(missing);
    } else {
      const room = await fetch(f.base + "/public/newsrooms/" + org.slug);
      expect(room.status).toBe(200);
      const dto = await room.json();
      expect(Object.keys(dto.logo).sort()).toEqual([
        "altText",
        "height",
        "publicId",
        "url",
        "width",
      ]);
      expect(dto.logo.publicId).toBe(asset.publicId);
      const cached = await fetch(url, {
        headers: { "If-None-Match": image.headers.get("etag") },
      });
      expect(cached.status).toBe(304);
    }
  }
  expect(await (await fetch(f.base + "/public/media/1/logo")).text()).toBe(
    missing,
  );
});
it("replaces and removes logo bytes with unchanged verification and safe audit records", async () => {
  const initial = await (await call("client/logo")).json(),
    old = (
      await f.db.query('SELECT * FROM "MediaAsset" WHERE id=$1', [
        initial.logo.id,
      ])
    ).rows[0];
  const replaced = await call("client/logo", "POST", form());
  expect(replaced.status).toBe(201);
  const state = await replaced.json();
  expect(state.logo.id).not.toBe(initial.logo.id);
  expect((await f.db.query('SELECT 1 FROM "MediaObject" WHERE "assetId"=$1',[initial.logo.id])).rowCount).toBe(0);
  expect((await f.db.query('SELECT 1 FROM "MediaObject" WHERE "assetId"=$1',[state.logo.id])).rowCount).toBe(1);
  expect(state.usage.assets).toBe(initial.usage.assets);
  expect(state.usage.storageBytes).toBe(initial.usage.storageBytes);
  expect(
    (
      await f.db.query(
        'SELECT "verificationStatus" FROM organisation WHERE id=$1',
        [org.id],
      )
    ).rows[0].verificationStatus,
  ).toBe("verified");
  for (const v of Object.values(old.variants))
    expect(fs.existsSync(path.join(f.uploads, v.key))).toBe(false);
  expect(
    (await fetch(f.base + "/public/media/" + old.publicId + "/logo")).status,
  ).toBe(404);
  const current = (
    await f.db.query('SELECT * FROM "MediaAsset" WHERE id=$1', [state.logo.id])
  ).rows[0];
  const removed = await call("client/logo", "DELETE", {});
  expect(removed.status).toBe(200);
  expect((await removed.json()).logo).toBeNull();
  expect((await f.db.query('SELECT 1 FROM "MediaObject" WHERE "assetId"=$1',[state.logo.id])).rowCount).toBe(0);
  for (const v of Object.values(current.variants))
    expect(fs.existsSync(path.join(f.uploads, v.key))).toBe(false);
  const events = (
    await f.db.query(
      'SELECT action,"oldValues","newValues" FROM audit_event WHERE "organisationId"=$1 AND action LIKE \'organisation_logo_%\' ORDER BY "createdAt"',
      [org.id],
    )
  ).rows;
  expect(events.map((e) => e.action)).toEqual([
    "organisation_logo_changed",
    "organisation_logo_changed",
    "organisation_logo_removed",
  ]);
  const text = JSON.stringify(events);
  for (const forbidden of [
    "ignored-logo",
    "storageKey",
    "uploaderId",
    "bytes",
    "token",
  ])
    expect(text).not.toContain(forbidden);
});
