const { beforeEach, afterEach } = require("@jest/globals");
const { FormData } = globalThis;
const { Blob } = require("node:buffer");
const { fixture } = require("./public-fixture.cjs");
const { randomUUID, randomBytes } = require("node:crypto");
const { Buffer } = require("node:buffer");
const sharp = require("sharp"),
  fs = require("node:fs"),
  path = require("node:path");
const origin = "http://localhost:32179",
  password = randomBytes(24).toString("base64url");
let f, base, a, org, r, png;
async function call(route, method = "GET", body, actor = a, headers = {}) {
  return fetch(base + "/" + route, {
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
async function json(route, method = "GET", body, actor = a, status = 200) {
  const res = await call(route, method, body, actor);
  const data = await res.json();
  expect({ status: res.status, code: data.code }).toEqual({
    status,
    code: undefined,
  });
  return data;
}
async function user() {
  const email = randomUUID() + "@example.invalid";
  await call(
    "auth/register",
    "POST",
    { name: "Media tester", email, password },
    null,
  );
  const msg = fs
    .readdirSync(f.dir)
    .map((n) => JSON.parse(fs.readFileSync(path.join(f.dir, n), "utf8")))
    .find((m) => m.to === email && m.purpose === "verify_email");
  expect(msg).toBeDefined();
  await call(
    "auth/verify-email",
    "POST",
    { token: new URL(msg.url).hash.slice(1) },
    null,
  );
  const res = await call("auth/login", "POST", { email, password }, null),
    data = await res.json();
  expect(res.status).toBe(200);
  return {
    cookie: res.headers.get("set-cookie").split(";")[0],
    csrf: data.csrfToken,
    id: (await f.db.query("SELECT id FROM auth_user WHERE email=$1", [email]))
      .rows[0].id,
    email,
  };
}
const route = (suffix = "") => "client/releases/" + r.id + "/media" + suffix;
function form(
  bytes = png,
  revision = r.revision,
  rights = "true",
  filename = "../hostile.jpg",
) {
  const data = new FormData();
  data.append("file", new Blob([bytes], { type: "text/html" }), filename);
  data.append("revision", String(revision));
  if (rights !== undefined) data.append("rights", rights);
  return data;
}
async function upload() {
  const result = await json(route(), "POST", form(), a, 201);
  r.revision = result.revision;
  return result;
}
async function patch(suffix, p) {
  const result = await json(route(suffix), "PATCH", {
    revision: r.revision,
    ...p,
  });
  r.revision = result.revision;
  return result;
}
beforeAll(async () => {
  f = await fixture(origin);
  png = await sharp({
    create: { width: 640, height: 400, channels: 3, background: "navy" },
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
it("binds inline images to one release and organisation, requires alt and protects placed assets",async()=>{
  const {doc,p}=require("./rich-payloads.cjs");
  const image=(await upload()).images[0];
  const bodyRich=doc(p("Local report"),{type:"image",attrs:{ref:image.publicId}});
  const write=(row,actor=a)=>call("client/releases/"+row.id,"PATCH",{revision:row.revision,bodyRich},actor);
  expect((await write(r)).status).toBe(400);
  await patch("/"+image.id,{altText:"The local team",caption:"Launch",credit:"Studio"});
  const second=await json("client/releases","POST",{},a,201);
  expect((await write(second)).status).toBe(400);
  const b=await user();
  await json("client/start","POST",{name:"Foreign organisation",acceptTerms:true},b,201);
  const foreign=await json("client/releases","POST",{},b,201);
  expect((await write(foreign,b)).status).toBe(400);
  expect((await write(r,b)).status).toBe(404);
  const ok=await write(r);
  expect(ok.status).toBe(200);
  const saved=await ok.json();
  expect(saved.body).toBe("Local report");
  expect(saved.bodyRich.doc.content[1].attrs.ref).toBe(image.publicId);
  expect((await call(route("/"+image.id),"DELETE",{revision:saved.revision})).status).toBe(409);
  expect((await call(route("/"+image.id),"PATCH",{revision:saved.revision,altText:""})).status).toBe(409);
  const duplicate=await json("client/releases/"+r.id+"/duplicate","POST",{},a,201);
  expect(duplicate.bodyRich.doc.content.map(n=>n.type)).toEqual(["paragraph"]);
});
afterEach(async () => {
  if (base) await f.stopApi(base);
});
beforeEach(async () => {
  base = await f.api(true);
  a = await user();
  await json(
    "client/start",
    "POST",
    { name: "Media organisation", acceptTerms: true },
    a,
    201,
  );
  org = (
    await f.db.query('SELECT id FROM organisation WHERE "createdBy"=$1', [a.id])
  ).rows[0].id;
  r = await json("client/releases", "POST", {}, a, 201);
});
it("stores only processed variants with opaque keys and serves them privately without storage or rights fields", async () => {
  const before = fs.readdirSync(f.uploads),
    state = await upload(),
    asset = state.images[0];
  expect(asset.hero).toBe(true);
  expect(state.usage.assets).toBe(1);
  expect(Object.keys(asset).sort()).toEqual([
    "altText",
    "caption",
    "credit",
    "hero",
    "id",
    "position",
    "publicId",
    "variants",
  ]);
  const row = (
    await f.db.query('SELECT * FROM "MediaAsset" WHERE id=$1', [asset.id])
  ).rows[0];
  expect(row.publicId).toMatch(/^[\w-]{32}$/);
  expect(row.processed).toBe(true);
  expect(row.rightsDeclaration).toBe("media-rights-v1-placeholder");
  expect(row.rightsAcceptedAt).toBeInstanceOf(Date);
  const keys = Object.values(row.variants).map((v) => v.key);
  expect(fs.readdirSync(f.uploads)).toEqual(before);
  const objects = (await f.db.query('SELECT key, bytes FROM "MediaObject" WHERE "assetId"=$1', [asset.id])).rows;
  expect(objects.map(o => o.key).sort()).toEqual(keys.sort());
  for (const [name, v] of Object.entries(row.variants)) {
    expect(v.key).toMatch(/^[a-f0-9-]{36}$/);
    const res = await call("client/media/" + asset.id + "/" + name);
    expect(res.status).toBe(200);
    expect(res.headers.get("cache-control")).toBe("private, no-store");
    expect(res.headers.get("x-content-type-options")).toBe("nosniff");
    expect(res.headers.get("content-type")).toBe("image/webp");
    const bytes = Buffer.from(await res.arrayBuffer());
    expect(bytes).not.toEqual(png);
    expect(bytes).toEqual(objects.find(o => o.key === v.key).bytes);
    const meta = await sharp(bytes).metadata();
    expect(meta.exif).toBeUndefined();
    expect(meta.width).toBe(v.width);
  }
  expect(
    (await call("client/media/" + asset.id + "/hero", "GET", undefined, null))
      .status,
  ).toBe(401);
});
it("restores missing objects only for the original image and its organisation owner", async () => {
  const { id } = (await upload()).images[0];
  const restore = (bytes, actor = a) => {
    const data = new FormData();
    data.append("file", new Blob([bytes]), "original.png");
    return call(route("/" + id + "/restore"), "POST", data, actor);
  };
  const objects = async () => (await f.db.query('SELECT * FROM "MediaObject" WHERE "assetId"=$1 ORDER BY key', [id])).rows;
  const previous = await objects();
  await f.db.query('DELETE FROM "MediaObject" WHERE "assetId"=$1', [id]);
  expect((await call("client/media/" + id + "/hero")).status).toBe(404);
  const other = await user();
  await json("client/start","POST",{name:"Other owner",acceptTerms:true},other,201);
  expect((await restore(png,other)).status).toBe(404);
  const changed = await sharp(png).negate().png().toBuffer();
  expect((await restore(changed)).status).toBe(400);
  expect(await objects()).toEqual([]);
  expect(await (await restore(png)).json()).toEqual({restored:3});
  expect(await (await restore(png)).json()).toEqual({restored:0});
  expect(await objects()).toEqual(previous);
  expect((await json(route())).revision).toBe(r.revision);
  expect((await call("client/media/" + id + "/hero")).status).toBe(200);
});
it("rejects invalid containers, corrupt inputs, missing rights, extra files and properties without rows or files", async () => {
  const initial = fs.readdirSync(f.uploads);
  for (const bytes of [
    Buffer.alloc(0),
    Buffer.from("<script/>"),
    Buffer.from("<svg/>"),
    png.subarray(0, 30),
    Buffer.concat([png, Buffer.from("<script/>")]),
  ])
    expect((await call(route(), "POST", form(bytes))).status).toBe(400);
  for (const rights of ["false", ""])
    expect((await call(route(), "POST", form(png, 0, rights))).status).toBe(
      400,
    );
  const multi = form();
  multi.append("file", new Blob([png]), "second.png");
  expect((await call(route(), "POST", multi)).status).toBe(400);
  const unknown = form();
  unknown.append("status", "Published");
  expect((await call(route(), "POST", unknown)).status).toBe(400);
  const tenant = form();
  tenant.append("organisationId", org);
  expect((await call(route(), "POST", tenant)).status).toBe(404);
  expect(
    (
      await f.db.query(
        'SELECT count(*)::int AS n FROM "MediaAsset" WHERE "organisationId"=$1',
        [org],
      )
    ).rows[0].n,
  ).toBe(0);
  expect(fs.readdirSync(f.uploads)).toEqual(initial);
});
it("ignores traversal, null-byte and RTL original filenames and declared Content-Type", async () => {
  for (const name of ["../../evil.jpg", "C:\\secret\\x.png", "\u202Egpj.exe"]) {
    await uploadWithName(name);
  }
  async function uploadWithName(name) {
    const res = await call(
      route(),
      "POST",
      form(png, r.revision, "true", name),
    );
    const data = await res.json();
    expect(res.status).toBe(201);
    r.revision = data.revision;
  }
  const rows = (
    await f.db.query(
      'SELECT variants FROM "MediaAsset" WHERE "organisationId"=$1',
      [org],
    )
  ).rows;
  expect(
    (await call(route(), "POST", form(png, r.revision, "true", "nul\0.jpg")))
      .status,
  ).toBe(400);
  expect(rows).toHaveLength(3);
  for (const row of rows)
    for (const v of Object.values(row.variants))
      expect(v.key).toMatch(/^[a-f0-9-]{36}$/);
});
it("isolates list, read, upload, metadata, order, hero, social and delete and rejects tenant tampering", async () => {
  const state = await upload(),
    id = state.images[0].id,
    b = await user();
  await json(
    "client/start",
    "POST",
    { name: "Other media organisation", acceptTerms: true },
    b,
    201,
  );
  for (const [suffix, method, body] of [
    ["", "GET"],
    ["", "POST", form()],
    ["/" + id, "PATCH", { revision: 1, altText: "attack" }],
    ["/order", "PATCH", { revision: 1, order: [id] }],
    ["/hero", "PATCH", { revision: 1, hero: id }],
    ["/social", "PATCH", { revision: 1, social: id }],
    ["/" + id, "DELETE", { revision: 1 }],
  ])
    expect((await call(route(suffix), method, body, b)).status).toBe(404);
  expect(
    (await call("client/media/" + id + "/hero", "GET", undefined, b)).status,
  ).toBe(404);
  for (const headers of [{ "x-organisation-id": org }, { "x-user-id": a.id }])
    expect((await call(route(), "GET", undefined, a, headers)).status).toBe(
      404,
    );
  expect((await call(route() + "?organisationId=" + org)).status).toBe(404);
  expect(
    (await call(route("/hero"), "PATCH", { revision: 1, hero: randomUUID() }))
      .status,
  ).toBe(404);
  expect(
    (
      await call(route("/hero"), "PATCH", {
        revision: 1,
        hero: id,
        status: "Published",
      })
    ).status,
  ).toBe(400);
});
it("uses one optimistic revision for text and every media mutation with no lost update", async () => {
  const state = await upload(),
    asset = state.images[0].id;
  const responses = await Promise.all(
    ["first", "second"].map((altText) =>
      call(route("/" + asset), "PATCH", { revision: 1, altText }),
    ),
  );
  expect(responses.map((x) => x.status).sort()).toEqual([200, 409]);
  const current = await json(route());
  r.revision = current.revision;
  expect(current.revision).toBe(2);
  expect(
    (
      await call("client/releases/" + r.id, "PATCH", {
        revision: 1,
        title: "stale text",
      })
    ).status,
  ).toBe(409);
  const before = fs.readdirSync(f.uploads);
  expect((await call(route(), "POST", form(png, 1))).status).toBe(409);
  expect(fs.readdirSync(f.uploads)).toEqual(before);
});
it("persists metadata at limits, hero, order and social choice; rejects one over each limit", async () => {
  await upload();
  let state = await upload();
  const [first, second] = state.images.map((x) => x.id);
  state = await patch("/" + first, {
    altText: "x".repeat(250),
    caption: "x".repeat(200),
    credit: "x".repeat(100),
  });
  expect(state.images[0].altText).toHaveLength(250);
  for (const [key, max] of [
    ["altText", 250],
    ["caption", 200],
    ["credit", 100],
  ])
    expect(
      (
        await call(route("/" + first), "PATCH", {
          revision: r.revision,
          [key]: "x".repeat(max + 1),
        })
      ).status,
    ).toBe(400);
  state = await patch("/hero", { hero: second });
  expect(state.images.filter((x) => x.hero).map((x) => x.id)).toEqual([second]);
  state = await patch("/order", { order: [second, first] });
  expect(state.images.map((x) => x.id)).toEqual([second, first]);
  state = await patch("/social", { social: first });
  expect(state.socialImageAssetId).toBe(first);
  expect(
    (
      await call(route("/order"), "PATCH", {
        revision: r.revision,
        order: [first, first],
      })
    ).status,
  ).toBe(400);
});
it("canonicalises video without a network fetch and starts duplicates without images while retaining video", async () => {
  await upload();
  await patch("/video", { video: "https://youtu.be/local-demo#fragment" });
  const { usage: usageBefore } = await json("client/media/usage");
  expect(usageBefore.assets).toBe(1);
  expect(usageBefore.storageBytes).toBeGreaterThan(0);
  const copy = await json(
    "client/releases/" + r.id + "/duplicate",
    "POST",
    {},
    a,
    201,
  );
  const media = await json("client/releases/" + copy.id + "/media");
  expect(copy.status).toBe("Draft");
  expect(media.images).toEqual([]);
  expect(media.videoUrl).toBe("https://youtu.be/local-demo");
  expect(
    (
      await f.db.query(
        'SELECT count(*)::int AS count FROM "ReleaseMedia" WHERE "releaseId"=$1',
        [copy.id],
      )
    ).rows[0].count,
  ).toBe(0);
  const { usage: usageAfter } = await json("client/media/usage");
  expect(usageAfter.assets).toBe(usageBefore.assets);
  expect(usageAfter.storageBytes).toBe(usageBefore.storageBytes);
  expect(
    (
      await call(route("/video"), "PATCH", {
        revision: r.revision,
        video: "https://youtube.com@evil.example/x",
      })
    ).status,
  ).toBe(400);
});
it("requires alt before submission, snapshots media immutably and prevents referenced-byte deletion", async () => {
  const state = await upload(),
    id = state.images[0].id;
  const opts = await json("client/releases/options"),
    contact = await json(
      "client/contacts",
      "POST",
      { name: "Press", role: "Press", email: "press@example.invalid" },
      a,
      201,
    );
  await f.db.query(
    "UPDATE organisation SET \"verificationStatus\"='verified' WHERE id=$1",
    [org],
  );
  r = await json("client/releases/" + r.id, "PATCH", {
    revision: r.revision,
    title: "Media release",
    body: Array(50).fill("word").join(" "),
    industries: [opts.industries[0].id],
    region: opts.regions[0].id,
    contactId: contact.id,
  });
  const submit = () =>
    call("client/releases/" + r.id + "/submit", "POST", {
      revision: r.revision,
      declarations: [true, true, true, true],
    });
  const bad = await submit();
  expect(bad.status).toBe(400);
  expect((await bad.json()).fields["media." + id + ".altText"]).toBeDefined();
  await patch("/" + id, {
    altText: "<script>plain text</script>",
    caption: "Safe caption",
  });
  await patch("/video", { video: "https://vimeo.com/123" });
  const submitted = await submit();
  expect(submitted.status).toBe(201);
  r = await submitted.json();
  const v = (
    await f.db.query(
      'SELECT id,snapshot::text AS bytes,snapshot FROM "ReleaseVersion" WHERE "releaseId"=$1',
      [r.id],
    )
  ).rows[0];
  expect(v.snapshot.media.images[0]).toMatchObject({
    assetId: id,
    altText: "<script>plain text</script>",
    hero: true,
  });
  expect(v.snapshot.media.videoUrl).toBe("https://vimeo.com/123");
  expect(
    (
      await call(route("/" + id), "PATCH", {
        revision: r.revision,
        altText: "locked",
      })
    ).status,
  ).toBe(409);
  r = await json(
    "client/releases/" + r.id + "/recall",
    "POST",
    { revision: r.revision },
    a,
    201,
  );
  await patch("/" + id, { altText: "Changed working copy" });
  expect(
    (await call(route("/" + id), "DELETE", { revision: r.revision })).status,
  ).toBe(409);
  expect(
    (
      await f.db.query(
        'SELECT snapshot::text AS bytes FROM "ReleaseVersion" WHERE id=$1',
        [v.id],
      )
    ).rows[0].bytes,
  ).toBe(v.bytes);
  await expect(
    f.db.query(
      'UPDATE "VersionMedia" SET "assetId"="assetId" WHERE "versionId"=$1',
      [v.id],
    ),
  ).rejects.toThrow(/immutable/);
  await expect(
    f.db.query('DELETE FROM "MediaAsset" WHERE id=$1', [id]),
  ).rejects.toThrow(/foreign key/);
});
it("deletes unsubmitted asset rows and variant files and cleans all assets on draft deletion", async () => {
  let state = await upload();
  const id = state.images[0].id,
    keys = (
      await f.db.query('SELECT variants FROM "MediaAsset" WHERE id=$1', [id])
    ).rows[0].variants;
  state = await json(route("/" + id), "DELETE", { revision: r.revision });
  r.revision = state.revision;
  expect(state.images).toEqual([]);
  expect((await f.db.query('SELECT 1 FROM "MediaObject" WHERE "assetId"=$1',[id])).rowCount).toBe(0);
  for (const v of Object.values(keys))
    expect(fs.existsSync(path.join(f.uploads, v.key))).toBe(false);
  state = await upload();
  const next = state.images[0].id,
    more = (
      await f.db.query('SELECT variants FROM "MediaAsset" WHERE id=$1', [next])
    ).rows[0].variants;
  await json("client/releases/" + r.id, "DELETE", { revision: r.revision });
  expect((await f.db.query('SELECT 1 FROM "MediaObject" WHERE "assetId"=$1',[next])).rowCount).toBe(0);
  expect(
    (await f.db.query('SELECT id FROM "MediaAsset" WHERE id=$1', [next])).rows,
  ).toEqual([]);
  for (const v of Object.values(more))
    expect(fs.existsSync(path.join(f.uploads, v.key))).toBe(false);
});
it("enforces the image cap at six and rejects the seventh without orphan files", async () => {
  for (let i = 0; i < 6; i++) await upload();
  const before = fs.readdirSync(f.uploads);
  const res = await call(route(), "POST", form());
  expect(res.status).toBe(409);
  expect((await res.json()).code).toBe("media_limit");
  expect(fs.readdirSync(f.uploads)).toEqual(before);
});
it("enforces organisation asset and processed-storage boundaries before persisting variants", async () => {
  const { mediaLimits } = await import("../dist/media/policy.js");
  await f.db.query(
    'INSERT INTO "MediaAsset"("storageKey","mimeType","sizeBytes","altText","rightsDeclaration","organisationId","uploaderId") SELECT gen_random_uuid()::text,\'image/webp\',1,\'\',\'fixture\',$1,$2 FROM generate_series(1,99)',
    [org, a.id],
  );
  let state = await upload();
  expect(state.usage.assets).toBe(100);
  expect((await call(route(), "POST", form())).status).toBe(409);
  await f.db.query(
    'DELETE FROM "MediaAsset" WHERE "organisationId"=$1 AND NOT processed',
    [org],
  );
  const size = (
    await f.db.query(
      'SELECT "sizeBytes" FROM "MediaAsset" WHERE "organisationId"=$1',
      [org],
    )
  ).rows[0].sizeBytes;
  const legacy = (
    await f.db.query(
      'INSERT INTO "MediaAsset"("storageKey","mimeType","sizeBytes","altText","rightsDeclaration","organisationId","uploaderId") VALUES (gen_random_uuid()::text,\'image/webp\',$1,\'\',\'fixture\',$2,$3) RETURNING id',
      [mediaLimits.storageBytes - 2 * Number(size), org, a.id],
    )
  ).rows[0].id;
  state = await upload();
  expect(state.usage.storageBytes).toBe(mediaLimits.storageBytes);
  await f.db.query(
    'UPDATE "MediaAsset" SET "sizeBytes"="sizeBytes"+1 WHERE id=$1',
    [legacy],
  );
  expect((await call(route(), "POST", form())).status).toBe(409);
});
it("rejects CSRF-less writes and reader-only or suspended users and organisations", async () => {
  expect(
    (await call(route(), "POST", form(), a, { "X-CSRF-Token": "" })).status,
  ).toBe(403);
  const b = await user();
  expect((await call(route(), "GET", undefined, b)).status).toBe(404);
  await f.db.query(
    "UPDATE organisation SET \"verificationStatus\"='suspended' WHERE id=$1",
    [org],
  );
  expect((await call(route())).status).toBe(403);
  expect((await call(route(), "POST", form())).status).toBe(403);
});
it("permits Contributors to edit release media and immediately revokes removed memberships", async () => {
  const b = await user();
  await f.db.query(
    'INSERT INTO organisation_membership("organisationId","userId",role) VALUES ($1,$2,\'client_contributor\')',
    [org, b.id],
  );
  const res = await call(route(), "POST", form(), b);
  expect(res.status).toBe(201);
  const state = await res.json();
  expect(
    (
      await call(
        route("/" + state.images[0].id),
        "PATCH",
        { revision: state.revision, altText: "Contributor alt" },
        b,
      )
    ).status,
  ).toBe(200);
  await f.db.query(
    'UPDATE organisation_membership SET "revokedAt"=now() WHERE "userId"=$1',
    [b.id],
  );
  expect((await call(route(), "GET", undefined, b)).status).toBe(404);
});
it("records safe media audits and blocks mutation of processed bytes in the database", async () => {
  const state = await upload(),
    id = state.images[0].id;
  await patch("/" + id, { altText: "Alt", caption: "Caption" });
  await patch("/video", { video: "https://youtu.be/demo" });
  const events = (
    await f.db.query(
      'SELECT action,"oldValues","newValues" FROM audit_event WHERE object=$1 AND action LIKE \'media_%\' ORDER BY "createdAt"',
      [r.id],
    )
  ).rows;
  expect(events.map((x) => x.action)).toEqual([
    "media_uploaded",
    "media_metadata",
    "media_video",
  ]);
  const text = JSON.stringify(events);
  for (const forbidden of [
    "storageKey",
    "../hostile",
    "base64",
    "bytes",
    "token",
  ])
    expect(text).not.toContain(forbidden);
  expect(events[1].oldValues.images[0].altText).toBe("");
  expect(events[1].newValues.images[0].altText).toBe("Alt");
  await expect(
    f.db.query(
      'UPDATE "MediaAsset" SET "storageKey"=gen_random_uuid()::text WHERE id=$1',
      [id],
    ),
  ).rejects.toThrow(/immutable/);
});

it("enforces thirty upload attempts per hour before accepting another body", async () => {
  for (let n = 0; n < 30; n++)
    expect((await call(route(), "POST", form(png, 0, "false"))).status).toBe(
      400,
    );
  const res = await call(route(), "POST", form());
  expect(res.status).toBe(429);
  expect((await res.json()).code).toBe("rate_limited");
  expect(
    (
      await f.db.query(
        'SELECT id FROM "MediaAsset" WHERE "organisationId"=$1',
        [org],
      )
    ).rows,
  ).toEqual([]);
});
it("blocks every non-editable status while retaining authenticated read access", async () => {
  const state = await upload(),
    id = state.images[0].id;
  for (const status of [
    "Submitted",
    "In Review",
    "Resubmitted",
    "Approved",
    "Scheduled",
    "Published",
    "Rejected",
    "Withdrawn/Unpublished",
  ]) {
    await f.db.query(
      'UPDATE "Release" SET status=$1,"publishedAt"=now() WHERE id=$2',
      [status, r.id],
    );
    expect(
      (
        await call(route("/" + id), "PATCH", {
          revision: r.revision,
          altText: "locked",
        })
      ).status,
    ).toBe(409);
    expect((await call(route(), "POST", form())).status).toBe(409);
    expect((await call(route())).status).toBe(200);
  }
});
