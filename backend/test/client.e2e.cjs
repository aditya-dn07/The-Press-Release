const { fixture } = require("./public-fixture.cjs");
const { beforeEach } = require("@jest/globals");
const { randomUUID, randomBytes } = require("node:crypto");
const { execFileSync } = require("node:child_process");
const fs = require("node:fs"),
  path = require("node:path");
let f, base, a, b;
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
function mail(email, purpose) {
  return fs
    .readdirSync(f.dir)
    .map((n) => JSON.parse(fs.readFileSync(path.join(f.dir, n), "utf8")))
    .filter((m) => m.to === email && m.purpose === purpose)
    .sort((x, y) => y.createdAt.localeCompare(x.createdAt))[0];
}
async function user() {
  const email = randomUUID() + "@example.invalid";
  await call(
    "auth/register",
    "POST",
    { email, name: "Fixture Reader", password },
    null,
  );
  await call(
    "auth/verify-email",
    "POST",
    { token: new URL(mail(email, "verify_email").url).hash.slice(1) },
    null,
  );
  const res = await call("auth/login", "POST", { email, password }, null);
  return {
    email,
    cookie: res.headers.get("set-cookie").split(";")[0],
    csrf: (await res.json()).csrfToken,
    id: (await f.db.query("SELECT id FROM auth_user WHERE email=$1", [email]))
      .rows[0].id,
  };
}
const start = (actor = a, name = "Local company") =>
  call("client/start", "POST", { name, acceptTerms: true }, actor);
async function org(actor = a, name) {
  const res = await start(actor, name);
  expect(res.status).toBe(201);
  return (
    await f.db.query('SELECT * FROM organisation WHERE "createdBy"=$1', [
      actor.id,
    ])
  ).rows[0];
}
function localEnv(nodeEnv = "development") {
  const cp = f.db.connectionParameters,
    url = new URL("postgresql://127.0.0.1:" + cp.port + "/" + cp.database);
  url.username = cp.user;
  url.password = cp.password;
  return {
    ...process.env,
    DATABASE_URL: url.href,
    NODE_ENV: nodeEnv,
    PORT: "3100",
    FRONTEND_URL: origin,
    COOKIE_SECURE: "false",
    MAIL_TRANSPORT: "local-outbox",
    REDIS_URL: "redis://127.0.0.1:56379",
    AUTH_SECRET: randomBytes(48).toString("base64url"),
    MFA_ENCRYPTION_KEY: randomBytes(32).toString("base64url"),
    TEST_OUTBOX_DIRECTORY: f.dir,
  };
}
function decide(slug, decision = "verified", nodeEnv = "development") {
  return execFileSync(
    process.execPath,
    [
      "dist/client/dev-decide.js",
      slug,
      "--decision",
      decision,
      "--note",
      "Local test evidence",
    ],
    { env: localEnv(nodeEnv), stdio: "pipe", encoding: "utf8" },
  );
}
const requestVerification = (actor = a) =>
  call(
    "client/verification",
    "POST",
    {
      statement: "I am authorised. Contact this organisation to confirm.",
      website: "https://example.invalid",
    },
    actor,
  );
beforeAll(async () => {
  f = await fixture(origin);
  base = f.base;
});
beforeEach(async () => {
  base = await f.api(true);
  a = await user();
  b = await user();
});
afterAll(async () => {
  if (f) await f.close();
});
it("activates the same identity without changing Reader data and serialises duplicate activation", async () => {
  await call("reader/saved/demo-bulletin-01", "PUT", {});
  await call("reader/follows/industry/technology", "PUT", {});
  await call("reader/preferences", "PATCH", {
    topics: ["research"],
    alertFrequency: "daily",
    newsletterOptIn: true,
  });
  const counts = () =>
    f.db.query(
      'SELECT (SELECT count(*) FROM "Bookmark" WHERE "userId"=$1) saves,(SELECT count(*) FROM "Follow" WHERE "userId"=$1) follows,(SELECT count(*) FROM "ReaderPreference" WHERE "userId"=$1) preferences,(SELECT count(*) FROM "ConsentEvent" WHERE "userId"=$1) consent,(SELECT count(*) FROM auth_session WHERE "userId"=$1) sessions',
      [a.id],
    );
  const before = await counts();
  const results = await Promise.all([start(), start()]);
  expect(results.map((r) => r.status).sort()).toEqual([201, 409]);
  expect(
    (
      await f.db.query(
        'SELECT count(*) FROM organisation WHERE "createdBy"=$1',
        [a.id],
      )
    ).rows[0].count,
  ).toBe("1");
  expect((await counts()).rows).toEqual(before.rows);
  expect((await (await call("me")).json()).id).toBe(a.id);
  expect((await (await call("client/dashboard")).json()).status).toBe(
    "unverified",
  );
  expect(
    (
      await f.db.query(
        "SELECT * FROM audit_event WHERE actor=$1 AND action='publisher_terms_accepted'",
        [a.id],
      )
    ).rows[0].newValues.version,
  ).toBe("publisher-terms-v1-placeholder");
  expect((await start(b, "admin")).status).toBe(400);
});
it("gives ten concurrent companies distinct slugs without a 500", async () => {
  const readers = [];
  for (let n = 0; n < 10; n++) readers.push(await user());
  const results = await Promise.all(
    readers.map((actor) => start(actor, "Same display name")),
  );
  expect(results.every((r) => r.status === 201)).toBe(true);
  const rows = await f.db.query(
    "SELECT slug FROM organisation WHERE name='Same display name'",
  );
  expect(new Set(rows.rows.map((r) => r.slug)).size).toBe(10);
  expect((await start(await user(), "公司")).status).toBe(201);
});
it("keeps tenant data scoped and rejects tampered references with 404", async () => {
  const one = await org(),
    two = await org(b);
  const contact = await (
    await call(
      "client/contacts",
      "POST",
      {
        name: "Private contact",
        role: "Press",
        email: "contact@example.invalid",
      },
      b,
    )
  ).json();
  for (const route of [
    "organisation",
    "team",
    "contacts",
    "newsroom",
    "notifications",
    "verification",
  ]) {
    expect(
      (await call("client/" + route + "?organisationId=" + two.id)).status,
    ).toBe(404);
    expect(
      (
        await call("client/" + route, "GET", undefined, a, {
          "x-organisation-id": two.id,
        })
      ).status,
    ).toBe(404);
  }
  expect(
    (
      await call("client/organisation", "PATCH", {
        name: "Injected",
        organisationId: two.id,
      })
    ).status,
  ).toBe(404);
  expect(
    (await call("client/contacts/" + contact.id, "DELETE", {})).status,
  ).toBe(404);
  expect((await call("organisations/" + two.id)).status).toBe(404);
  expect((await call("client/dashboard", "GET", undefined, null)).status).toBe(
    401,
  );
  expect(
    (
      await call("client/organisation", "PATCH", { name: "No csrf" }, a, {
        "X-CSRF-Token": "",
      })
    ).status,
  ).toBe(403);
  expect(
    (await f.db.query("SELECT name FROM organisation WHERE id=$1", [one.id]))
      .rows[0].name,
  ).toBe("Local company");
});
async function join(organisation, owner = a, contributor = b) {
  expect(
    (
      await call(
        "client/invitations",
        "POST",
        { email: contributor.email },
        owner,
      )
    ).status,
  ).toBe(201);
  const token = new URL(
    mail(contributor.email, "contributor_invite").url,
  ).hash.slice(1);
  expect(
    (
      await call(
        "organisations/" + organisation.id + "/invitations/accept",
        "POST",
        { token },
        contributor,
      )
    ).status,
  ).toBe(204);
  return token;
}
it("enforces Contributor roles, immediate removal and voluntary leave with Reader deletion", async () => {
  const company = await org();
  const token = await join(company);
  for (const endpoint of ["organisation", "newsroom", "verification", "team"])
    expect((await call("client/" + endpoint, "GET", undefined, b)).status).toBe(
      403,
    );
  expect(
    (
      await call(
        "client/contacts",
        "POST",
        {
          name: "Contributor contact",
          role: "Press",
          email: "press@example.invalid",
        },
        b,
      )
    ).status,
  ).toBe(201);
  expect(
    (
      await call(
        "organisations/" + company.id + "/invitations/accept",
        "POST",
        { token },
        b,
      )
    ).status,
  ).toBe(400);
  expect((await call("client/members/" + b.id, "DELETE", {})).status).toBe(204);
  expect((await call("client/contacts", "GET", undefined, b)).status).toBe(404);
  expect((await call("reader/profile", "GET", undefined, b)).status).toBe(200);
  expect(
    (
      await call("reader/delete", "POST", {
        password,
        confirmation: "DELETE MY ACCOUNT",
      })
    ).status,
  ).toBe(403);
  await join(company);
  expect((await call("client/leave", "POST", {}, b)).status).toBe(204);
  expect(
    (
      await call(
        "reader/delete",
        "POST",
        { password, confirmation: "DELETE MY ACCOUNT" },
        b,
      )
    ).status,
  ).toBe(204);
  expect((await call("client/leave", "POST", {})).status).toBe(403);
});
it("refuses invitation acceptance by an existing organisation member", async () => {
  const company = await org();
  await org(b);
  await call("client/invitations", "POST", { email: b.email });
  const token = new URL(mail(b.email, "contributor_invite").url).hash.slice(1);
  expect(
    (
      await call(
        "organisations/" + company.id + "/invitations/accept",
        "POST",
        { token },
        b,
      )
    ).status,
  ).toBe(409);
});
it("requests verification, shares CLI transitions/history and re-verifies identity edits", async () => {
  const company = await org();
  expect((await requestVerification()).status).toBe(201);
  expect((await requestVerification()).status).toBe(409);
  expect(() => decide(company.slug, "verified", "production")).toThrow();
  expect(() => decide(company.slug, "verified", "test")).toThrow();
  expect(decide(company.slug)).toContain("LOCAL DEVELOPMENT SYSTEM");
  const settings = {
    description: "<script>alert(1)</script>",
    website: null,
    socialLinks: ["https://example.invalid/social"],
    slug: company.slug,
    active: true,
  };
  expect((await call("client/newsroom", "PATCH", settings)).status).toBe(200);
  const room = await (await call("public/newsrooms/" + company.slug)).json();
  expect(room.description).toBe(settings.description);
  expect(Object.keys(room).sort()).toEqual(
    [
      "logo",
      "slug",
      "name",
      "isDemo",
      "description",
      "website",
      "socialLinks",
      "items",
      "next",
      "previous",
    ].sort(),
  );
  expect(room.logo).toBeNull();
  expect(
    (await call("client/newsroom", "PATCH", { ...settings, slug: "new-slug" }))
      .status,
  ).toBe(409);
  for (const website of ["javascript:alert(1)", "data:text/plain,x"])
    expect(
      (await call("client/newsroom", "PATCH", { ...settings, website })).status,
    ).toBe(400);
  expect(
    (await call("client/organisation", "PATCH", { name: "Changed name" }))
      .status,
  ).toBe(409);
  expect(
    (
      await call("client/organisation", "PATCH", {
        name: "Changed name",
        confirmReverification: true,
      })
    ).status,
  ).toBe(200);
  expect((await call("public/newsrooms/" + company.slug)).status).toBe(404);
  expect(
    (await (await call("client/verification")).json()).history,
  ).toHaveLength(3);
  await expect(
    f.db.query(
      'UPDATE "OrganisationVerificationDecision" SET "evidenceNote"=\'tampered\' WHERE "organisationId"=$1',
      [company.id],
    ),
  ).rejects.toThrow();
  decide(company.slug, "rejected");
  expect((await requestVerification()).status).toBe(201);
  decide(company.slug, "rejected");
  expect((await requestVerification()).status).toBe(201);
  decide(company.slug, "rejected");
  expect((await requestVerification()).status).toBe(429);
  expect(
    (
      await f.db.query(
        "SELECT * FROM audit_event WHERE \"organisationId\"=$1 AND action IN ('organisation_profile_changed','organisation_newsroom_changed')",
        [company.id],
      )
    ).rows.every((r) => r.oldValues && r.newValues),
  ).toBe(true);
});
it("blocks suspended organisations and accounts, Reader-only and staff-only client access", async () => {
  expect((await call("client/dashboard")).status).toBe(404);
  await f.db.query(
    "INSERT INTO staff_assignment(\"userId\",role) VALUES($1,'editor')",
    [b.id],
  );
  expect((await call("client/dashboard", "GET", undefined, b)).status).toBe(
    403,
  );
  const company = await org();
  await requestVerification();
  decide(company.slug, "suspended");
  expect((await call("client/context")).status).toBe(200);
  expect((await call("client/contacts")).status).toBe(403);
  expect(
    (await call("client/organisation", "PATCH", { name: "Blocked" })).status,
  ).toBe(403);
  await f.db.query("UPDATE auth_user SET status='suspended' WHERE id=$1", [
    a.id,
  ]);
  expect((await call("client/context")).status).toBe(401);
});
it("creates private notifications for owners, marks read and escapes outbox HTML", async () => {
  const company = await org(a, "<script>alert(1)</script> Company");
  await requestVerification();
  decide(company.slug, "verified");
  await join(company);
  const list = await (await call("client/notifications")).json();
  expect(list.items.length).toBeGreaterThanOrEqual(4);
  expect(list.unread).toBe(list.items.length);
  expect(
    (
      await call(
        "client/notifications/" + list.items[0].id + "/read",
        "POST",
        {},
        b,
      )
    ).status,
  ).toBe(404);
  expect(
    (
      await call(
        "client/notifications/" + list.items[0].id + "/read",
        "POST",
        {},
      )
    ).status,
  ).toBe(201);
  expect((await call("client/notifications/read-all", "POST", {})).status).toBe(
    201,
  );
  expect((await (await call("client/notifications")).json()).unread).toBe(0);
  const notifications = fs
    .readdirSync(f.dir)
    .map((n) => JSON.parse(fs.readFileSync(path.join(f.dir, n), "utf8")))
    .filter((m) => m.purpose === "client_notification" && m.to === a.email);
  expect(notifications.length).toBeGreaterThanOrEqual(4);
  expect(
    notifications.every(
      (m) => m.html.includes("&lt;script&gt;") && !m.html.includes("<script>"),
    ),
  ).toBe(true);
});
it("enforces client write, contact, member and activation limits", async () => {
  const company = await org();
  for (let n = 0; n < 30; n++)
    expect(
      (
        await call("client/contacts", "POST", {
          name: "Contact " + n,
          role: "Press",
          email: "press@example.invalid",
        })
      ).status,
    ).toBe(201);
  expect(
    (
      await call("client/contacts", "POST", {
        name: "Extra",
        role: "Press",
        email: "press@example.invalid",
      })
    ).status,
  ).toBe(429);
  const second = await org(b);
  await f.db.query(
    "INSERT INTO \"ClientContact\"(\"organisationId\",name,role,email) SELECT $1,'Fixture','Press','test@example.invalid' FROM generate_series(1,50)",
    [second.id],
  );
  expect(
    (
      await call(
        "client/contacts",
        "POST",
        { name: "Extra", role: "Press", email: "press@example.invalid" },
        b,
      )
    ).status,
  ).toBe(409);
  for (let n = 0; n < 9; n++) {
    const id = randomUUID();
    await f.db.query(
      "INSERT INTO auth_user(id,name,email,\"emailVerifiedAt\") VALUES($1,'Fixture member',$2,now())",
      [id, id + "@example.invalid"],
    );
    await f.db.query(
      'INSERT INTO organisation_membership("organisationId","userId",role) VALUES($1,$2,\'client_contributor\')',
      [second.id, id],
    );
  }
  expect(
    (
      await call(
        "client/invitations",
        "POST",
        { email: "new@example.invalid" },
        b,
      )
    ).status,
  ).toBe(409);
  const limited = await user();
  for (let n = 0; n < 3; n++)
    expect((await start(limited, "admin")).status).toBe(400);
  expect((await start(limited, "Valid new company")).status).toBe(429);
  await f.db.query('UPDATE auth_user SET "emailVerifiedAt"=null WHERE id=$1', [
    b.id,
  ]);
  expect((await call("client/context", "GET", undefined, b)).status).toBe(401);
  expect(company.id).toBeTruthy();
});
it("commits a verification request even if notification email delivery fails", async () => {
  const company = await org();
  const previous = { ...process.env };
  Object.assign(process.env, localEnv("test"));
  let app;
  try {
    const { NestFactory } = await import("@nestjs/core"),
      { AppModule } = await import("../dist/app.module.js");
    const { MailPort } = await import("../dist/auth/mail.js"),
      { ClientService } = await import("../dist/client/client.service.js");
    app = await NestFactory.createApplicationContext(AppModule, {
      logger: false,
    });
    app.get(MailPort).send = () => {
      throw Error("Local adapter failure");
    };
    const session = (
      await f.db.query('SELECT id FROM auth_session WHERE "userId"=$1', [a.id])
    ).rows[0].id;
    await app
      .get(ClientService)
      .requestVerification(
        { userId: a.id, sessionId: session },
        { statement: "Local authority", website: null },
      );
    expect(
      (
        await f.db.query(
          'SELECT "verificationStatus" FROM organisation WHERE id=$1',
          [company.id],
        )
      ).rows[0].verificationStatus,
    ).toBe("pending_verification");
    expect(
      (
        await f.db.query(
          'SELECT state FROM "Notification" WHERE "organisationId"=$1',
          [company.id],
        )
      ).rows[0].state,
    ).toBe("failed");
  } finally {
    if (app) await app.close();
    for (const key of Object.keys(process.env))
      if (!(key in previous)) delete process.env[key];
    Object.assign(process.env, previous);
  }
});
