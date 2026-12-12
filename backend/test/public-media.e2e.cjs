const { fixture } = require("./public-fixture.cjs");
const { randomUUID, randomBytes } = require("node:crypto");
let f, r, asset, version, publicId;
const origin = "http://localhost:32179";
const endpoint = (id = publicId, variant = "hero") =>
  f.base + "/public/media/" + id + "/" + variant;
async function detail(slug = "demo-bulletin-01") {
  const res = await fetch(f.base + "/public/releases/" + slug);
  expect(res.status).toBe(200);
  return res.json();
}
beforeAll(async () => {
  f = await fixture(origin);
  r = (
    await f.db.query('SELECT * FROM "Release" WHERE slug=$1', [
      "demo-bulletin-01",
    ])
  ).rows[0];
  version = (
    await f.db.query('SELECT * FROM "ReleaseVersion" WHERE id=$1', [
      r.publishedVersionId,
    ])
  ).rows[0];
  asset = (
    await f.db.query(
      'SELECT a.* FROM "MediaAsset" a JOIN "VersionMedia" vm ON vm."assetId"=a.id WHERE vm."versionId"=$1',
      [version.id],
    )
  ).rows[0];
  publicId = asset.publicId;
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
it("seeds at least twelve demo Published image snapshots idempotently without changing old versions", async () => {
  const data = () =>
    f.db.query(
      'SELECT r.id,r."publishedVersionId",vm."assetId",v.snapshot::text AS snapshot FROM "Release" r JOIN "ReleaseVersion" v ON v.id=r."publishedVersionId" JOIN "VersionMedia" vm ON vm."versionId"=v.id JOIN "MediaAsset" a ON a.id=vm."assetId" WHERE r."isDemo" AND a."isDemo" AND r.status=\'Published\' ORDER BY r.id',
    );
  const before = (await data()).rows;
  expect(before.length).toBeGreaterThanOrEqual(12);
  f.seed();
  expect((await data()).rows).toEqual(before);
  expect(
    (
      await f.db.query(
        'SELECT count(*)::int AS n FROM "ReleaseVersion" WHERE "releaseId"=$1',
        [r.id],
      )
    ).rows[0].n,
  ).toBe(2);
  await expect(
    f.db.query('UPDATE "ReleaseVersion" SET snapshot=snapshot WHERE id=$1', [
      version.id,
    ]),
  ).rejects.toThrow(/immutable/);
  expect((await detail()).media.images[0].altText).toMatch(/placeholder/i);
});
it("serves only fixed variants with exact security/cache headers and conditional ETags", async () => {
  for (const variant of ["thumb", "hero", "social"]) {
    const res = await fetch(endpoint(publicId, variant));
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("image/webp");
    expect(res.headers.get("cache-control")).toBe("public, max-age=0, must-revalidate");
    expect(res.headers.get("x-content-type-options")).toBe("nosniff");
    expect(res.headers.get("content-security-policy")).toBe(
      "default-src 'none'; sandbox",
    );
    expect(res.headers.get("cross-origin-resource-policy")).toBe(
      "cross-origin",
    );
    expect(res.headers.get("content-disposition")).toBe(
      'inline; filename="image.webp"',
    );
    const tag = res.headers.get("etag");
    expect(tag).toMatch(/^"[a-f0-9]{64}"$/);
    expect((await res.arrayBuffer()).byteLength).toBeGreaterThan(0);
    for (const supplied of [tag, "W/" + tag, '"other", ' + tag, "*"]) {
      const cached = await fetch(endpoint(publicId, variant), {
        headers: { "If-None-Match": supplied },
      });
      expect(cached.status).toBe(304);
      expect(await cached.text()).toBe("");
      expect(cached.headers.get("etag")).toBe(tag);
      expect(cached.headers.get("cache-control")).toBe("public, max-age=0, must-revalidate");
    }
  }
});
it("returns one identical uncached 404 for hidden states, future times, guesses and wrong variants, even with an old ETag", async () => {
  const tag = (await fetch(endpoint())).headers.get("etag");
  let expected;
  async function missing(url = endpoint()) {
    const res = await fetch(url, { headers: { "If-None-Match": tag } });
    expect(res.status).toBe(404);
    expect(res.headers.get("cache-control")).toBe("no-store");
    expect(res.headers.get("etag")).toBeNull();
    expect(res.headers.get("x-content-type-options")).toBe("nosniff");
    expect(res.headers.get("content-security-policy")).toBe(
      "default-src 'none'; sandbox",
    );
    const body = await res.text();
    expected ??= body;
    expect(body).toBe(expected);
  }
  for (const state of [
    "Draft",
    "Submitted",
    "In Review",
    "Changes Requested",
    "Resubmitted",
    "Approved",
    "Scheduled",
    "Rejected",
    "Withdrawn/Unpublished",
  ]) {
    await f.db.query('UPDATE "Release" SET status=$1 WHERE id=$2', [
      state,
      r.id,
    ]);
    try {
      await missing();
    } finally {
      await f.db.query(
        "UPDATE \"Release\" SET status='Published' WHERE id=$1",
        [r.id],
      );
    }
  }
  await f.db.query(
    'UPDATE "Release" SET "publishedAt"=now()+interval \'1 day\' WHERE id=$1',
    [r.id],
  );
  try {
    await missing();
  } finally {
    await f.db.query('UPDATE "Release" SET "publishedAt"=$1 WHERE id=$2', [
      r.publishedAt,
      r.id,
    ]);
  }
  for (const status of ["suspended", "denied"]) {
    await f.db.query(
      'UPDATE organisation SET "verificationStatus"=$1 WHERE id=$2',
      [status, r.organisationId],
    );
    try {
      await missing();
    } finally {
      await f.db.query(
        "UPDATE organisation SET \"verificationStatus\"='verified' WHERE id=$1",
        [r.organisationId],
      );
    }
  }
  for (const id of ["1", randomUUID(), randomBytes(24).toString("base64url")])
    await missing(endpoint(id));
  for (const variant of ["original", "logo", "storageKey", "unknown"])
    await missing(endpoint(publicId, variant));
  const off = await f.api(false);
  await missing(off + "/public/media/" + publicId + "/hero");
});
it("never leaks working-copy metadata or newly attached assets and changes public images only with the selected version", async () => {
  const original = await detail(),
    bytes = JSON.stringify(version.snapshot);
  await f.db.query(
    'UPDATE "ReleaseMedia" SET "altText"=$1,caption=$1,credit=$1,hero=false WHERE "releaseId"=$2',
    ["PRIVATE WORKING COPY", r.id],
  );
  const id = randomUUID(),
    opaque = randomBytes(24).toString("base64url");
  await f.db.query(
    'INSERT INTO "MediaAsset"(id,"publicId",processed,variants,"storageKey","mimeType","sizeBytes",width,height,"altText","rightsDeclaration","organisationId","uploaderId","isDemo") VALUES ($1,$2,true,$3,$4,\'image/webp\',$5,640,400,\'\',\'fixture\',$6,$7,true)',
    [
      id,
      opaque,
      asset.variants,
      randomUUID(),
      asset.sizeBytes,
      r.organisationId,
      asset.uploaderId,
    ],
  );
  await f.db.query(
    'INSERT INTO "ReleaseMedia"("releaseId","organisationId","assetId",position,hero,"altText") VALUES ($1,$2,$3,1,true,\'PRIVATE NEW IMAGE\')',
    [r.id, r.organisationId, id],
  );
  try {
    expect((await detail()).media).toEqual(original.media);
    expect((await fetch(endpoint(opaque))).status).toBe(404);
    expect((await fetch(endpoint())).status).toBe(200);
    const snapshot = {
      ...version.snapshot,
      media: {
        images: [
          {
            assetId: id,
            publicId: opaque,
            altText: "Approved fixture image",
            caption: "Fixture caption",
            credit: "Fixture",
            position: 0,
            hero: true,
          },
        ],
        socialImageAssetId: id,
        videoUrl: "https://youtu.be/local-demo",
      },
    };
    const next = (
      await f.db.query(
        'INSERT INTO "ReleaseVersion"(number,snapshot,"releaseId","organisationId","submittedById") VALUES (3,$1,$2,$3,$4) RETURNING id',
        [snapshot, r.id, r.organisationId, version.submittedById],
      )
    ).rows[0].id;
    await f.db.query(
      'INSERT INTO "VersionMedia"("releaseId","organisationId","versionId","assetId") VALUES ($1,$2,$3,$4)',
      [r.id, r.organisationId, next, id],
    );
    await f.db.query(
      'UPDATE "Release" SET "publishedVersionId"=$1 WHERE id=$2',
      [next, r.id],
    );
    expect((await fetch(endpoint())).status).toBe(404);
    expect((await fetch(endpoint(opaque))).status).toBe(200);
    expect((await detail()).media.images[0].publicId).toBe(opaque);
    expect((await detail()).media.videoUrl).toBe("https://youtu.be/local-demo");
    expect(
      JSON.stringify(
        (
          await f.db.query(
            'SELECT snapshot FROM "ReleaseVersion" WHERE id=$1',
            [version.id],
          )
        ).rows[0].snapshot,
      ),
    ).toBe(bytes);
  } finally {
    await f.db.query(
      'UPDATE "Release" SET "publishedVersionId"=$1 WHERE id=$2',
      [version.id, r.id],
    );
  }
});
it("fails closed without an explicit Published version and enforces the version ownership FK", async () => {
  await f.db.query(
    'UPDATE "Release" SET "publishedVersionId"=null WHERE id=$1',
    [r.id],
  );
  try {
    expect((await fetch(endpoint())).status).toBe(404);
    expect((await detail()).media.images).toEqual([]);
  } finally {
    await f.db.query(
      'UPDATE "Release" SET "publishedVersionId"=$1 WHERE id=$2',
      [version.id, r.id],
    );
  }
  const other = (
    await f.db.query(
      'SELECT id FROM "ReleaseVersion" WHERE "releaseId"<>$1 LIMIT 1',
      [r.id],
    )
  ).rows[0].id;
  await expect(
    f.db.query('UPDATE "Release" SET "publishedVersionId"=$1 WHERE id=$2', [
      other,
      r.id,
    ]),
  ).rejects.toThrow(/foreign key/);
});
it("whitelists nested media fields across detail, list, featured, related and newsroom projections", async () => {
  const routes = [
    "releases?limit=50",
    "releases/" + r.slug,
    "featured?limit=50",
    "releases/" + r.slug + "/related",
    "newsrooms/demo-field-studio?limit=50",
  ];
  for (const route of routes) {
    const response = await fetch(f.base + "/public/" + route);
    expect(response.status).toBe(200);
    const data = await response.json();
    const text = JSON.stringify(data);
    for (const key of [
      "storageKey",
      "uploaderId",
      "rightsDeclaration",
      "rightsAcceptedAt",
      "assetId",
      "organisationId",
      "exif",
      "snapshot",
      "publishedVersionId",
    ])
      expect(text).not.toContain('"' + key + '"');
    for (const v of Object.values(asset.variants))
      expect(text).not.toContain(v.key);
  }
  const media = (await detail()).media;
  expect(Object.keys(media).sort()).toEqual([
    "images",
    "socialImage",
    "videoUrl",
  ]);
  for (const image of media.images) {
    expect(Object.keys(image).sort()).toEqual([
      "altText",
      "caption",
      "credit",
      "hero",
      "position",
      "publicId",
      "variants",
    ]);
    for (const v of Object.values(image.variants))
      expect(Object.keys(v).sort()).toEqual(["height", "url", "width"]);
  }
});
