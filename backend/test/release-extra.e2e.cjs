const {Buffer}=require('node:buffer');
const { fixture } = require("./public-fixture.cjs");
const { Client } = require("pg"),
  { randomBytes, randomUUID } = require("node:crypto");
require("dotenv").config({ quiet: true });
it("preserves stable private cursors, membership policy and committed submissions when mail fails", async () => {
  const f = await fixture("http://localhost:32179"),
    before = { ...process.env };
  let app;
  try {
    const cp = f.db.connectionParameters,
      u = new URL("postgresql://127.0.0.1:" + cp.port + "/" + cp.database);
    u.username = cp.user;
    u.password = cp.password;
    Object.assign(process.env, {
      NODE_ENV: "test",
      DATABASE_URL: u.href,
      PORT: "3100",
      FRONTEND_URL: "http://localhost:32179",
      COOKIE_SECURE: "false",
      MAIL_TRANSPORT: "test",
      AUTH_SECRET: randomBytes(48).toString("base64url"),
      MFA_ENCRYPTION_KEY: randomBytes(32).toString("base64url"),
    });
    await import("reflect-metadata");
    const { NestFactory } = await import("@nestjs/core"),
      { AppModule } = await import("../dist/app.module.js");
    const { ReleaseService } =
        await import("../dist/releases/release.service.js"),
      { MailPort } = await import("../dist/auth/mail.js"),
      { ClientNotifications } =
        await import("../dist/client/notifications.service.js"),
      { PrismaService } = await import("../dist/prisma.service.js");
    app = await NestFactory.createApplicationContext(AppModule, {
      logger: false,
    });
    const id = randomUUID(),
      session = randomUUID(),
      org = randomUUID(),
      contact = randomUUID();
    await f.db.query(
      'INSERT INTO auth_user(id,name,email,"emailVerifiedAt") VALUES ($1,$2,$3,now())',
      [id, "Fixture owner", randomUUID() + "@example.invalid"],
    );
    await f.db.query(
      'INSERT INTO auth_session(id,"userId",digest,"expiresAt") VALUES ($1,$2,$3,now()+interval \'1 day\')',
      [session, id, randomBytes(32).toString("hex")],
    );
    await f.db.query(
      'INSERT INTO organisation(id,name,"verificationStatus") VALUES ($1,$2,$3)',
      [org, "Organisation <script>unsafe</script>", "verified"],
    );
    await f.db.query(
      'INSERT INTO organisation_membership("organisationId","userId",role) VALUES ($1,$2,$3)',
      [org, id, "client_owner"],
    );
    await f.db.query(
      'INSERT INTO "ClientContact"(id,"organisationId",name,role,email) VALUES ($1,$2,$3,$4,$5)',
      [contact, org, "Press contact", "Press", "press@example.invalid"],
    );
    const s = { userId: id, sessionId: session },
      service = app.get(ReleaseService),
      created = [];
    for (let i = 0; i < 14; i++) created.push(await service.create(s));
    const entitlements=()=>f.db.query('SELECT id FROM "Entitlement" ORDER BY id');
    const installed=(await entitlements()).rows;f.seed();expect((await entitlements()).rows).toEqual(installed);
    expect((await f.db.query('SELECT count(*)::int AS n FROM "Entitlement" e JOIN "Package" p ON p.id=e."packageId" WHERE p.code=$1',['launch-placeholder'])).rows[0].n).toBe((await f.db.query('SELECT count(*)::int AS n FROM organisation')).rows[0].n);
    const first = await service.list(s, {}),
      second = await service.list(s, { page: first.next });
    await expect(
      service.list(s, {
        page: Buffer.from(
          JSON.stringify(["2026-01-01T00:00:00Z", "-".repeat(36)]),
        ).toString("base64url"),
      }),
    ).rejects.toMatchObject({ status: 400 });
    await expect(
      service.list(s, {
        page: Buffer.from(
          JSON.stringify(["2026-01-01T00:00:00Z", randomUUID()]),
        ).toString("base64url"),
      }),
    ).rejects.toMatchObject({ status: 404 });
    expect(first.items).toHaveLength(12);
    expect(second.items).toHaveLength(2);
    expect(
      new Set([...first.items, ...second.items].map((x) => x.id)).size,
    ).toBe(14);
    expect([...first.items, ...second.items].map((x) => x.id).sort()).toEqual(
      created.map((x) => x.id).sort(),
    );
    const industry = (await f.db.query('SELECT id FROM "Industry" LIMIT 1'))
        .rows[0].id,
      region = (await f.db.query('SELECT id FROM "Region" LIMIT 1')).rows[0].id;
    const r = await service.patch(s, created[0].id, {
      revision: 0,
      title: "Safe headline",
      summary: "Summary",
      body: Array(50).fill("word").join(" "),
      industries: [industry],
      region,
      contactId: contact,
    });
    const sent = [];
    app.get(MailPort).send = (m) => {
      sent.push(m);
      throw Error("Local simulated send failure");
    };
    await service.transition(s, r.id, r.revision, "submit", [
      true,
      true,
      true,
      true,
    ]);
    expect((await service.get(s, r.id)).status).toBe("Submitted");
    expect(
      (
        await f.db.query(
          'SELECT state FROM "Notification" WHERE "organisationId"=$1',
          [org],
        )
      ).rows[0].state,
    ).toBe("failed");
    expect(sent[0].html).toContain("&lt;script&gt;");
    expect(sent[0].html).not.toContain("<script>");
    // Legacy hostile headlines remain escaped by the reused notification mechanism.
    await app
      .get(ClientNotifications)
      .queue(
        app.get(PrismaService),
        org,
        "release_submitted",
        "<script>hostile headline</script>",
      );
    await app.get(ClientNotifications).flush(org);
    expect(sent.at(-1).html).toContain(
      "&lt;script&gt;hostile headline&lt;/script&gt;",
    );
    for (let i = 0; i < 120; i++) {
      try {
        await service.patch(s, created[1].id, {
          revision: 999,
          title: "stale",
        });
      } catch (e) {
        if (i === 119) expect(e.getStatus()).toBe(429);
      }
    }
    // No hidden test connection remains open at cleanup.
    const probe = new Client(f.db.connectionParameters);
    await probe.connect();
    await probe.end();
  } finally {
    if (app) await app.close();
    for (const key of Object.keys(process.env))
      if (!(key in before)) delete process.env[key];
    Object.assign(process.env, before);
    await f.close();
  }
});
