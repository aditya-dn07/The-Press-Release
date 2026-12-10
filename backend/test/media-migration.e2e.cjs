const { Client } = require("pg"),
  fs = require("node:fs"),
  path = require("node:path"),
  os = require("node:os");
const { randomUUID } = require("node:crypto"),
  { execFileSync } = require("node:child_process");
require("dotenv").config({ quiet: true });
it("upgrades migration 15 to private media without changing old content or versions", async () => {
  const u = new URL(process.env.DATABASE_URL);
  expect(u.hostname).toBe("127.0.0.1");
  expect(u.port).toBe("55432");
  expect(u.pathname).toBe("/press_release");
  const admin = new Client({ connectionString: u.href });
  await admin.connect();
  const name = "test_upgrade_" + randomUUID().replaceAll("-", ""),
    scratch = fs.mkdtempSync(path.join(os.tmpdir(), "release-schema-upgrade-"));
  let db,
    created = false;
  try {
    await admin.query("CREATE DATABASE " + name);
    created = true;
    u.pathname = "/" + name;
    const migrations = fs
      .readdirSync("prisma/migrations")
      .filter((n) => /^\d/.test(n))
      .sort();
    for (const entry of migrations.filter(
      (n) => n < "202612100016_private_media",
    ))
      fs.cpSync(
        path.resolve("prisma/migrations", entry),
        path.join(scratch, "migrations", entry),
        { recursive: true },
      );
    fs.copyFileSync(
      "prisma/migrations/migration_lock.toml",
      path.join(scratch, "migrations/migration_lock.toml"),
    );
    const config = path.join(scratch, "config.mjs");
    fs.writeFileSync(
      config,
      "export default " +
        JSON.stringify({
          schema: path.resolve("prisma/schema.prisma"),
          migrations: { path: path.join(scratch, "migrations") },
          datasource: { url: u.href },
        }),
    );
    const migrate = () =>
      execFileSync(
        process.execPath,
        [
          "node_modules/prisma/build/index.js",
          "migrate",
          "deploy",
          "--config",
          config,
        ],
        {
          env: { ...process.env, DATABASE_URL: u.href },
          stdio: "pipe",
          encoding: "utf8",
        },
      );
    migrate();
    db = new Client({ connectionString: u.href });
    await db.connect();
    expect(
      (await db.query('SELECT count(*)::int AS n FROM "_prisma_migrations"'))
        .rows[0].n,
    ).toBe(15);
    const actor = (
      await db.query(
        "INSERT INTO auth_user(id,name,email) VALUES ($1,$2,$3) RETURNING id",
        [randomUUID(), "Migration tester", randomUUID() + "@example.invalid"],
      )
    ).rows[0].id;
    const org = (
      await db.query(
        "INSERT INTO organisation(name) VALUES ($1) RETURNING id",
        ["Existing company"],
      )
    ).rows[0].id;
    const r = (
      await db.query(
        'INSERT INTO "Release"(title,slug,body,"organisationId","updatedAt") VALUES ($1,$2,$3,$4,now()) RETURNING id',
        ["Previous content", randomUUID(), "Existing body", org],
      )
    ).rows[0].id;
    await db.query(
      'INSERT INTO "ReleaseVersion"(number,snapshot,"organisationId","releaseId","submittedById") VALUES (1,$1,$2,$3,$4)',
      [{ content: "Preserve byte-identical" }, org, r, actor],
    );
    const original = (
      await db.query(
        'SELECT snapshot::text FROM "ReleaseVersion" WHERE "releaseId"=$1',
        [r],
      )
    ).rows[0].snapshot;
    await db.query(
      'INSERT INTO "MediaAsset"("storageKey","mimeType","sizeBytes","altText","rightsDeclaration","organisationId","uploaderId") VALUES ($1,\'image/png\',8,\'old alt\',\'legacy\',$2,$3)',
      [randomUUID(), org, actor],
    );
    const latest = migrations.find((n) => n === "202612100016_private_media");
    expect(latest).toBe("202612100016_private_media");
    fs.cpSync(
      path.resolve("prisma/migrations", latest),
      path.join(scratch, "migrations", latest),
      { recursive: true },
    );
    expect(migrate()).toContain(latest);
    const row = (
      await db.query(
        'SELECT title,body,revision,"firstSubmittedAt" FROM "Release" WHERE id=$1',
        [r],
      )
    ).rows[0];
    expect(row).toMatchObject({
      title: "Previous content",
      body: "Existing body",
      revision: 0,
    });
    expect(row.firstSubmittedAt).toBeNull();
    expect(
      (
        await db.query(
          'SELECT "videoUrl","socialImageAssetId" FROM "Release" WHERE id=$1',
          [r],
        )
      ).rows[0],
    ).toEqual({ videoUrl: null, socialImageAssetId: null });
    const old = (
      await db.query(
        'SELECT "publicId",processed,variants FROM "MediaAsset" WHERE "organisationId"=$1',
        [org],
      )
    ).rows[0];
    expect(old.processed).toBe(false);
    expect(old.variants).toEqual({});
    expect(old.publicId).toMatch(/^[a-f0-9]{64}$/);
    expect(
      (
        await db.query(
          'SELECT snapshot::text FROM "ReleaseVersion" WHERE "releaseId"=$1',
          [r],
        )
      ).rows[0].snapshot,
    ).toBe(original);
    await expect(
      db.query(
        'UPDATE "ReleaseVersion" SET snapshot=snapshot WHERE "releaseId"=$1',
        [r],
      ),
    ).rejects.toThrow(/immutable/);
    expect(migrate()).toMatch(/No pending migrations/i);
  } finally {
    if (db) await db.end();
    try {
      if (created) await admin.query("DROP DATABASE " + name);
    } finally {
      await admin.end();
      fs.rmSync(scratch, { recursive: true, force: true });
    }
  }
});
