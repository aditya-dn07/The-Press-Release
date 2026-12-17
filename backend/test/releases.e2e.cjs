const { fixture } = require("./public-fixture.cjs");
const { beforeEach } = require("@jest/globals");
const { randomBytes, randomUUID } = require("node:crypto");
const fs = require("node:fs"),
  path = require("node:path");
const password = randomBytes(24).toString("base64url"),
  origin = "http://localhost:32179";
let f, base, a, org, contact, options;
async function call(route, method = "GET", body, actor = a, headers = {}) {
  return fetch(base + "/" + route, {
    method,
    headers: {
      Origin: origin,
      "Content-Type": "application/json",
      ...(actor ? { Cookie: actor.cookie, "X-CSRF-Token": actor.csrf } : {}),
      ...headers,
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}
async function result(route, method = "GET", body, actor = a, code = 200) {
  const res = await call(route, method, body, actor);
  const json = res.status === 204 ? {} : await res.json();
  expect({ status: res.status, code: json.code }).toEqual({
    status: code,
    code: undefined,
  });
  return json;
}
async function user() {
  const email = randomUUID() + "@example.invalid";
  await result(
    "auth/register",
    "POST",
    { name: "Release fixture", email, password },
    null,
    202,
  );
  const message = fs
    .readdirSync(f.dir)
    .map((n) => JSON.parse(fs.readFileSync(path.join(f.dir, n), "utf8")))
    .find((m) => m.to === email && m.purpose === "verify_email");
  await result(
    "auth/verify-email",
    "POST",
    { token: new URL(message.url).hash.slice(1) },
    null,
    204,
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
const create = () => result("client/releases", "POST", {}, a, 201);
const save = (r, p) =>
  result("client/releases/" + r.id, "PATCH", { revision: r.revision, ...p });
function valid() {
  return {
    title: "Research briefing",
    summary: "Community research update",
    body: Array(50).fill("word").join(" "),
    industries: [options.industries[0].id],
    region: options.regions[0].id,
    contactId: contact.id,
    tags: ["Research Update"],
    boilerplate: "Local company boilerplate",
  };
}
beforeAll(async () => {
  f = await fixture(origin);
});
afterAll(async () => {
  if (f) await f.close();
});
beforeEach(async () => {
  base = await f.api(true);
  a = await user();
  await result(
    "client/start",
    "POST",
    { name: "Organisation <script>fixture</script>", acceptTerms: true },
    a,
    201,
  );
  org = (
    await f.db.query('SELECT * FROM organisation WHERE "createdBy"=$1', [a.id])
  ).rows[0];
  await f.db.query(
    'UPDATE organisation SET "verificationStatus"=\'verified\',"newsroomActive"=true WHERE id=$1',
    [org.id],
  );
  contact = await result(
    "client/contacts",
    "POST",
    {
      name: "Press contact",
      role: "Communications",
      email: "contact@example.invalid",
    },
    a,
    201,
  );
  options = await result("client/releases/options");
});
it("isolates every action and rejects tenant/identity tampering with 404", async () => {
  const r = await create(),
    b = await user();
  await result(
    "client/start",
    "POST",
    { name: "Other company", acceptTerms: true },
    b,
    201,
  );
  for (const [path, method, body] of [
    ["", "GET"],
    ["", "PATCH", { revision: 0, title: "attack" }],
    ["", "DELETE", { revision: 0 }],
    ["/duplicate", "POST", {}],
    ["/preview", "GET"],
    [
      "/submit",
      "POST",
      { revision: 0, declarations: [true, true, true, true] },
    ],
    ["/recall", "POST", { revision: 0 }],
  ]) {
    expect(
      (await call("client/releases/" + r.id + path, method, body, b)).status,
    ).toBe(404);
  }
  expect(
    (await result("client/releases", "GET", undefined, b)).items,
  ).toHaveLength(0);
  for (const method of ["GET", "PATCH"])
    expect(
      (
        await call(
          "client/releases/" +
            r.id +
            (method === "GET" ? "?organisationId=" + org.id : ""),
          method,
          method === "PATCH"
            ? { revision: 0, organisationId: org.id }
            : undefined,
          b,
        )
      ).status,
    ).toBe(404);
  for (const key of ["x-organisation-id", "x-user-id"])
    expect(
      (
        await call("client/releases", "GET", undefined, a, {
          [key]: randomUUID(),
        })
      ).status,
    ).toBe(404);
  expect(
    (
      await call("client/releases/" + r.id, "PATCH", {
        revision: 0,
        status: "Published",
      })
    ).status,
  ).toBe(400);
  expect(
    (
      await call(
        "client/releases/" + r.id,
        "PATCH",
        { revision: 0, title: "bad" },
        a,
        { "X-CSRF-Token": "" },
      )
    ).status,
  ).toBe(403);
});
it("supports incomplete drafts, field errors, future UTC times and real taxonomy validation", async () => {
  let r = await create();
  r = await save(r, { summary: "Incomplete" });
  const invalid = await call("client/releases/" + r.id + "/submit", "POST", {
    revision: r.revision,
    declarations: [true, true, true, true],
  });
  expect(invalid.status).toBe(400);
  expect(Object.keys((await invalid.json()).fields)).toEqual(
    expect.arrayContaining([
      "title",
      "body",
      "industries",
      "region",
      "contactId",
    ]),
  );
  for (const p of [
    { industries: [randomUUID()] },
    { region: randomUUID() },
    { topics: [randomUUID()] },
    {
      city: options.cities[0].id,
      region: options.regions.find((x) => x.id !== options.cities[0].regionId)
        .id,
    },
  ]) {
    expect(
      (
        await call("client/releases/" + r.id, "PATCH", {
          revision: r.revision,
          ...p,
        })
      ).status,
    ).toBe(400);
  }
  for (const local of ["2027-09-26T02:30", "2027-04-04T02:30"])
    expect(
      (
        await call("client/releases/" + r.id, "PATCH", {
          revision: r.revision,
          requestedLocal: local,
        })
      ).status,
    ).toBe(400);
  r = await save(r, { ...valid(), requestedLocal: "2027-07-01T12:00" });
  expect(r.requestedAt).toBe("2027-07-01T00:00:00.000Z");
  r = await save(r, { requestedLocal: "2020-01-01T12:00" });
  const past = await call("client/releases/" + r.id + "/submit", "POST", {
    revision: r.revision,
    declarations: [true, true, true, true],
  });
  expect(past.status).toBe(400);
  expect((await past.json()).fields.requestedLocal).toBeTruthy();
});
it("serialises competing edits without overwrites and generates concurrent unique slugs", async () => {
  const r = await create();
  const results = await Promise.all(
    ["First", "Second"].map((title) =>
      call("client/releases/" + r.id, "PATCH", { revision: 0, title }),
    ),
  );
  expect(results.map((x) => x.status).sort()).toEqual([200, 409]);
  const conflict = await results.find((x) => x.status === 409).json();
  expect(conflict.code).toBe("stale_revision");
  expect(conflict.current.revision).toBe(1);
  const drafts = await Promise.all(Array.from({ length: 10 }, () => create()));
  const saved = await Promise.all(
    drafts.map((d) => save(d, { title: "Identical headline" })),
  );
  expect(new Set(saved.map((x) => x.slug)).size).toBe(10);
  for (const slug of ["admin", "client"])
    expect(
      (await call("client/releases/" + r.id, "PATCH", { revision: 1, slug }))
        .status,
    ).toBe(400);
});
it("enforces Contributor capabilities, verification state and immediate revoked access", async () => {
  const b = await user();
  await f.db.query(
    'INSERT INTO organisation_membership("organisationId","userId",role) VALUES ($1,$2,$3)',
    [org.id, b.id, "client_contributor"],
  );
  let r = await result("client/releases", "POST", {}, b, 201);
  r = await result(
    "client/releases/" + r.id,
    "PATCH",
    { revision: 0, title: "Contributor story" },
    b,
  );
  expect(
    (await call("client/releases/" + r.id + "/preview", "GET", undefined, b))
      .status,
  ).toBe(200);
  expect(
    (await call("client/releases/" + r.id + "/duplicate", "POST", {}, b))
      .status,
  ).toBe(201);
  for (const action of ["submit", "recall"])
    expect(
      (
        await call(
          "client/releases/" + r.id + "/" + action,
          "POST",
          {
            revision: r.revision,
            ...(action === "submit"
              ? { declarations: [true, true, true, true] }
              : {}),
          },
          b,
        )
      ).status,
    ).toBe(403);
  expect(
    (
      await call(
        "client/releases/" + r.id,
        "DELETE",
        { revision: r.revision },
        b,
      )
    ).status,
  ).toBe(403);
  for (const state of ["unverified", "pending_verification", "denied"]) {
    await f.db.query(
      'UPDATE organisation SET "verificationStatus"=$1 WHERE id=$2',
      [state, org.id],
    );
    r = await save(r, valid());
    const submit = await call("client/releases/" + r.id + "/submit", "POST", {
      revision: r.revision,
      declarations: [true, true, true, true],
    });
    expect(submit.status).toBe(403);
    expect((await submit.json()).code).toBe("organisation_not_verified");
  }
  await f.db.query(
    'UPDATE organisation SET "verificationStatus"=$1 WHERE id=$2',
    ["suspended", org.id],
  );
  expect((await call("client/releases")).status).toBe(403);
  await f.db.query(
    'UPDATE organisation SET "verificationStatus"=$1 WHERE id=$2',
    ["verified", org.id],
  );
  await f.db.query(
    'UPDATE organisation_membership SET "revokedAt"=now() WHERE "userId"=$1',
    [b.id],
  );
  expect(
    (await call("client/releases/" + r.id, "GET", undefined, b)).status,
  ).toBe(404);
  const reader = await user();
  expect((await call("client/releases", "GET", undefined, reader)).status).toBe(
    404,
  );
  await f.db.query(
    'INSERT INTO staff_assignment("userId",role) VALUES ($1,$2)',
    [reader.id, "editor"],
  );
  expect((await call("client/releases", "GET", undefined, reader)).status).toBe(
    403,
  );
  await f.db.query('UPDATE auth_user SET "emailVerifiedAt"=NULL WHERE id=$1', [
    a.id,
  ]);
  expect((await call("client/releases")).status).toBe(401);
  await f.db.query('UPDATE auth_user SET "emailVerifiedAt"=now() WHERE id=$1', [
    a.id,
  ]);
  await f.db.query("UPDATE auth_user SET status='suspended' WHERE id=$1", [
    a.id,
  ]);
  expect((await call("client/releases")).status).toBe(401);
});
it("creates exactly one immutable snapshot for ten parallel submissions and locks content", async () => {
  const r = await save(await create(), { ...valid(), summary: "", body: '> '+Array(48).fill('word').join(' ')+'\n> — Named Person' });
  expect(
    (
      await call("client/releases/" + r.id + "/submit", "POST", {
        revision: r.revision,
        declarations: [true, false, true, true],
      })
    ).status,
  ).toBe(400);
  const responses = await Promise.all(
    Array.from({ length: 10 }, () =>
      call("client/releases/" + r.id + "/submit", "POST", {
        revision: r.revision,
        declarations: [true, true, true, true],
      }),
    ),
  );
  expect(responses.filter((x) => x.status === 201)).toHaveLength(1);
  expect(responses.some((x) => x.status === 500)).toBe(false);
  const rows = (
    await f.db.query('SELECT * FROM "ReleaseVersion" WHERE "releaseId"=$1', [
      r.id,
    ])
  ).rows;
  expect(rows).toHaveLength(1);
  expect(rows[0].snapshot.declaration).toMatchObject({
    version: "release-declarations-v1-placeholder",
    user: a.id,
    releaseVersion: 1,
    accepted: [true, true, true, true],
  });
  expect(rows[0].snapshot.contact.email).toBe("contact@example.invalid");
  expect(rows[0].snapshot.boilerplate).toBe(valid().boilerplate);
  await expect(
    f.db.query('UPDATE "ReleaseVersion" SET snapshot=snapshot WHERE id=$1', [
      rows[0].id,
    ]),
  ).rejects.toThrow(/immutable/);
  const current = await result("client/releases/" + r.id);
  expect(
    (
      await call("client/releases/" + r.id, "PATCH", {
        revision: current.revision,
        title: "overwrite",
      })
    ).status,
  ).toBe(409);
});
it("recalls Submitted only; resubmits Changes Requested as N+1 and preserves version 1", async () => {
  let r = await save(await create(), valid());
  r = await result(
    "client/releases/" + r.id + "/submit",
    "POST",
    { revision: r.revision, declarations: [true, true, true, true] },
    a,
    201,
  );
  const duplicate = await result(
    "client/releases/" + r.id + "/duplicate",
    "POST",
    {},
    a,
    201,
  );
  expect(duplicate.status).toBe("Draft");
  expect(duplicate.versions).toEqual([]);
  expect(duplicate.slug).not.toBe(r.slug);
  const version1 = (
    await f.db.query(
      'SELECT snapshot::text FROM "ReleaseVersion" WHERE "releaseId"=$1',
      [r.id],
    )
  ).rows[0].snapshot;
  r = await result(
    "client/releases/" + r.id + "/recall",
    "POST",
    { revision: r.revision },
    a,
    201,
  );
  expect(r.status).toBe("Draft");
  expect(
    (await call("client/releases/" + r.id, "DELETE", { revision: r.revision }))
      .status,
  ).toBe(409);
  expect(
    (
      await call("client/releases/" + r.id, "PATCH", {
        revision: r.revision,
        slug: "changed-after-submit",
      })
    ).status,
  ).toBe(409);
  await f.db.query('UPDATE "Release" SET status=$1 WHERE id=$2', [
    "In Review",
    r.id,
  ]);
  expect(
    (
      await call("client/releases/" + r.id + "/recall", "POST", {
        revision: r.revision,
      })
    ).status,
  ).toBe(409);
  await f.db.query('UPDATE "Release" SET status=$1 WHERE id=$2', [
    "Changes Requested",
    r.id,
  ]);
  r = await save(r, { title: "Revised headline" });
  r = await result(
    "client/releases/" + r.id + "/resubmit",
    "POST",
    { revision: r.revision, declarations: [true, true, true, true] },
    a,
    201,
  );
  expect(r.status).toBe("Resubmitted");
  expect(r.versions.map((v) => v.number)).toEqual([2, 1]);
  expect(
    (
      await f.db.query(
        'SELECT snapshot::text FROM "ReleaseVersion" WHERE "releaseId"=$1 AND number=1',
        [r.id],
      )
    ).rows[0].snapshot,
  ).toBe(version1);
});
it("enforces word, draft and rolling submission caps with no consumed credits", async () => {
  let r = await save(await create(), {
    ...valid(),
    body: Array(49).fill("word").join(" "),
  });
  expect(
    (
      await call("client/releases/" + r.id + "/submit", "POST", {
        revision: r.revision,
        declarations: [true, true, true, true],
      })
    ).status,
  ).toBe(400);
  r = await save(r, { ...valid(), body: Array(801).fill("word").join(" ") });
  expect(
    (
      await call("client/releases/" + r.id + "/submit", "POST", {
        revision: r.revision,
        declarations: [true, true, true, true],
      })
    ).status,
  ).toBe(400);
  r = await save(r, { body: Array(800).fill("word").join(" ") });
  expect(
    (
      await call("client/releases/" + r.id + "/submit", "POST", {
        revision: r.revision,
        declarations: [true, true, true, true],
      })
    ).status,
  ).toBe(201);
  for (let n = 0; n < 4; n++)
    await f.db.query(
      'INSERT INTO "ReleaseVersion"(number,snapshot,"organisationId","releaseId","submittedById") VALUES ($1,$2,$3,$4,$5)',
      [n + 2, {}, org.id, r.id, a.id],
    );
  const another = await save(await create(), valid());
  const capped = await call(
    "client/releases/" + another.id + "/submit",
    "POST",
    { revision: another.revision, declarations: [true, true, true, true] },
  );
  expect(capped.status).toBe(409);
  expect((await capped.json()).code).toBe("submission_limit");
  await f.db.query(
    'INSERT INTO "Release"(title,slug,"organisationId","updatedAt") SELECT $1,$2||i,$3,now() FROM generate_series(1,48) i',
    ["Cap draft", randomUUID(), org.id],
  );
  await create();
  const cap = await call("client/releases", "POST", {});
  expect(cap.status).toBe(409);
  expect((await cap.json()).code).toBe("draft_limit");
  const e = await result("client/releases/entitlements");
  expect(e).toMatchObject({
    name: "Launch placeholder",
    price: null,
    creditsConsumed: false,
  });
  expect(e.limits.bodyMax).toBe(800);
  expect(
    (
      await f.db.query(
        'SELECT * FROM "CreditLedgerEntry" WHERE "organisationId"=$1',
        [org.id],
      )
    ).rows,
  ).toHaveLength(0);
});
it("duplicates independently without versions/history, deletes never-submitted drafts and audits without bodies", async () => {
  const r = await save(await create(), valid()),
    copy = await result(
      "client/releases/" + r.id + "/duplicate",
      "POST",
      {},
      a,
      201,
    );
  expect(copy.slug).not.toBe(r.slug);
  expect(copy.versions).toEqual([]);
  expect(copy.status).toBe("Draft");
  await save(copy, { title: "Independent copy" });
  expect((await result("client/releases/" + r.id)).title).toBe(r.title);
  expect(
    (await call("client/releases/" + copy.id, "DELETE", { revision: 1 }))
      .status,
  ).toBe(200);
  expect((await call("client/releases/" + copy.id)).status).toBe(404);
  const audit = (
    await f.db.query(
      'SELECT "oldValues","newValues" FROM audit_event WHERE object=$1 AND action=$2',
      [r.id, "release_saved"],
    )
  ).rows[0];
  expect(audit.newValues).toMatchObject({
    title: r.title,
    slug: r.slug,
    status: "Draft",
    industries: r.industries,
    requestedAt: null,
  });
  expect(audit.oldValues.title).toBe("");
  expect(JSON.stringify(audit)).not.toContain(valid().body);
});
it("keeps API-created private lifecycle records off every public projection and count", async () => {
  let r = await save(await create(), valid());
  const totals = await Promise.all(
    ["industries", "locations"].map(async (p) =>
      (await fetch(base + "/public/" + p)).json(),
    ),
  );
  async function hidden() {
    for (const path of [
      "releases?limit=50",
      "featured?limit=50",
      "releases?q=Research&limit=50",
      "releases/demo-bulletin-01/related",
      "newsrooms/" + org.slug,
    ]) {
      const res = await fetch(base + "/public/" + path);
      expect(res.status).toBe(200);
      expect(JSON.stringify(await res.json())).not.toContain(r.slug);
    }
    expect((await fetch(base + "/public/releases/" + r.slug)).status).toBe(404);
    for (const [i, p] of ["industries", "locations"].entries())
      expect(await (await fetch(base + "/public/" + p)).json()).toEqual(
        totals[i],
      );
  }
  await hidden();
  r = await result(
    "client/releases/" + r.id + "/submit",
    "POST",
    { revision: r.revision, declarations: [true, true, true, true] },
    a,
    201,
  );
  await hidden();
  r = await result(
    "client/releases/" + r.id + "/recall",
    "POST",
    { revision: r.revision },
    a,
    201,
  );
  await hidden();
  await f.db.query('UPDATE "Release" SET status=$1 WHERE id=$2', [
    "Changes Requested",
    r.id,
  ]);
  await hidden();
});
it("uses owner notifications and escapes email; submission attempts are rate-limited", async () => {
  let r = await save(await create(), valid());
  r = await result(
    "client/releases/" + r.id + "/submit",
    "POST",
    { revision: r.revision, declarations: [true, true, true, true] },
    a,
    201,
  );
  await result(
    "client/releases/" + r.id + "/recall",
    "POST",
    { revision: r.revision },
    a,
    201,
  );
  const notifications = await result("client/notifications");
  expect(notifications.items.map((x) => x.event)).toEqual(
    expect.arrayContaining(["release_submitted", "release_recalled"]),
  );
  const messages = fs
    .readdirSync(f.dir)
    .map((n) => JSON.parse(fs.readFileSync(path.join(f.dir, n), "utf8")))
    .filter((m) => m.purpose === "client_notification");
  expect(messages.some((m) => m.html.includes("&lt;script&gt;"))).toBe(true);
  expect(messages.some((m) => m.html.includes("<script>"))).toBe(false);
  for (let i = 0; i < 4; i++)
    await call("client/releases/" + r.id + "/submit", "POST", {
      revision: -1,
      declarations: [true, true, true, true],
    });
  // Invalid DTOs do not charge domain quotas. Valid attempts do.
  for (let i = 0; i < 4; i++)
    await call("client/releases/" + r.id + "/submit", "POST", {
      revision: 999,
      declarations: [true, true, true, true],
    });
  expect(
    (
      await call("client/releases/" + r.id + "/submit", "POST", {
        revision: 999,
        declarations: [true, true, true, true],
      })
    ).status,
  ).toBe(429);
});

it("accepts the exact configured field boundaries and rejects each overflow before submission", async () => {
  const extra = [];
  for (let i = 0; i < 3; i++)
    extra.push(
      (
        await f.db.query(
          'INSERT INTO "Topic"(slug,name) VALUES ($1,$2) RETURNING id',
          [randomUUID(), "Boundary topic"],
        )
      ).rows[0].id,
    );
  const max = {
    ...valid(),
    title: "t".repeat(150),
    summary: "s".repeat(300),
    body: Array(800).fill("word").join(" "),
    byline: "b".repeat(100),
    location: "l".repeat(100),
    seoTitle: "s".repeat(70),
    seoDescription: "d".repeat(170),
    boilerplate: "b".repeat(1500),
    industries: options.industries.slice(0, 3).map((x) => x.id),
    topics: [...options.topics.map((x) => x.id), ...extra],
    tags: Array.from({ length: 10 }, (_, i) => "t" + i + "x".repeat(28)),
  };
  const r = await save(await create(), max);
  for (const [key, overflow] of Object.entries({
    title: "t".repeat(151),
    summary: "s".repeat(301),
    byline: "b".repeat(101),
    location: "l".repeat(101),
    seoTitle: "s".repeat(71),
    seoDescription: "d".repeat(171),
    boilerplate: "b".repeat(1501),
    industries: options.industries.slice(0, 4).map((x) => x.id),
    topics: [...max.topics, randomUUID()],
    tags: [...max.tags, "extra"],
  }))
    expect(
      (
        await call("client/releases/" + r.id, "PATCH", {
          revision: r.revision,
          [key]: overflow,
        })
      ).status,
    ).toBe(400);
  expect(
    (
      await call("client/releases/" + r.id, "PATCH", {
        revision: r.revision,
        tags: ["t".repeat(31)],
      })
    ).status,
  ).toBe(400);
  const submitted = await result(
    "client/releases/" + r.id + "/submit",
    "POST",
    { revision: r.revision, declarations: [true, true, true, true] },
    a,
    201,
  );
  expect(submitted.versions).toHaveLength(1);
});
it("counts extracted words, permits Contributor draft writes and freezes the exact Owner submission",async()=>{
  const {doc,p,link}=require("./rich-payloads.cjs");
  const b=await user();
  await f.db.query('INSERT INTO organisation_membership("organisationId","userId",role) VALUES ($1,$2,$3)',[org.id,b.id,"client_contributor"]);
  let r=await create();
  const path="client/releases/"+r.id;
  const submit=actor=>call(path+"/submit","POST",{revision:r.revision,declarations:[true,true,true,true]},actor);
  for(const words of [49,801,50]){
    const text=Array(words).fill("word").join(" ");
    const bodyRich=doc(p(text,[link("https://example.org/these/words/are/not/counted")]));
    const request={...valid(),bodyRich,revision:r.revision};
    r=await result(path,"PATCH",request,b);
    expect(r.body).toBe(text);
    expect(r.bodyRich).toEqual(bodyRich);
    expect((await call(path,"PATCH",request,b)).status).toBe(409);
    if(words!==50)expect((await submit(a)).status).toBe(400);
  }
  expect((await submit(b)).status).toBe(403);
  expect((await submit(a)).status).toBe(201);
  const read=async()=>(await f.db.query('SELECT snapshot FROM "ReleaseVersion" WHERE "releaseId"=$1',[r.id])).rows[0].snapshot;
  const original=await read();
  expect(original.content.bodyRich).toEqual(r.bodyRich);
  expect(original.content.contentFormat).toBe(1);
  const saved=await result(path);
  expect((await call(path,"PATCH",{revision:saved.revision,bodyRich:doc(p("Rewrite"))},b)).status).toBe(409);
  expect(await read()).toEqual(original);
});
