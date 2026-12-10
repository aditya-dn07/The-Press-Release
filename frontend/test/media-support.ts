import { expect, type Page } from "@playwright/test";
import { randomUUID, randomBytes } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { createRequire } from "node:module";
import { execFileSync } from "node:child_process";
const localRequire = createRequire(join(process.cwd(), "package.json"));
const sharp = localRequire("../backend/node_modules/sharp") as (
  input: unknown,
) => {
  png(): { toBuffer(): Promise<Buffer> };
  withExif(data: unknown): { jpeg(): { toBuffer(): Promise<Buffer> } };
};
export async function sample(gps = false) {
  const image = sharp({
    create: { width: 640, height: 400, channels: 3, background: "navy" },
  });
  return gps
    ? image
        .withExif({
          IFD0: { Artist: "LOCAL DEMO" },
          IFD3: {
            GPSLatitudeRef: "N",
            GPSLatitude: "1/1 2/1 3/1",
            GPSLongitudeRef: "E",
            GPSLongitude: "4/1 5/1 6/1",
          },
        })
        .jpeg()
        .toBuffer()
    : image.png().toBuffer();
}
export async function actor(page: Page, origin: string) {
  const email = randomUUID() + "@example.invalid",
    password = randomBytes(24).toString("base64url");
  expect(
    (
      await page.request.post("/api/auth/register", {
        headers: { Origin: origin },
        data: { name: "Media fixture", email, password },
      })
    ).status(),
  ).toBe(202);
  const message = readdirSync(process.env.READER_TEST_OUTBOX!)
    .map((n) =>
      JSON.parse(
        readFileSync(join(process.env.READER_TEST_OUTBOX!, n), "utf8"),
      ),
    )
    .find((m) => m.to === email && m.purpose === "verify_email");
  expect(message).toBeDefined();
  expect(
    (
      await page.request.post("/api/auth/verify-email", {
        headers: { Origin: origin },
        data: { token: new URL(message.url).hash.slice(1) },
      })
    ).status(),
  ).toBe(204);
  const res = await page.request.post("/api/auth/login", {
    headers: { Origin: origin },
    data: { email, password },
  });
  expect(res.status()).toBe(200);
  const csrf = (await res.json()).csrfToken;
  return { email, headers: { Origin: origin, "X-CSRF-Token": csrf } };
}
export async function mutate(
  page: Page,
  headers: Record<string, string>,
  path: string,
  data: unknown,
  method = "POST",
) {
  const res = await page.request.fetch("/api/" + path, {
    method,
    headers,
    data,
  });
  const text = await res.text();
  expect(res.ok(), text).toBe(true);
  return text ? JSON.parse(text) : undefined;
}
export async function decide(slug: string) {
  execFileSync(
    process.execPath,
    [
      "dist/client/dev-decide.js",
      slug,
      "--decision",
      "verified",
      "--note",
      "Local media browser fixture",
    ],
    {
      cwd: join(process.cwd(), "../backend"),
      stdio: "pipe",
      env: {
        ...process.env,
        NODE_ENV: "development",
        DATABASE_URL: process.env.CLIENT_TEST_DATABASE_URL,
        REDIS_URL: "redis://127.0.0.1:56379",
        PORT: "3100",
        FRONTEND_URL: "http://127.0.0.1:32179",
        COOKIE_SECURE: "false",
        MAIL_TRANSPORT: "local-outbox",
        AUTH_SECRET: randomBytes(48).toString("base64url"),
        MFA_ENCRYPTION_KEY: randomBytes(32).toString("base64url"),
        TEST_OUTBOX_DIRECTORY: process.env.READER_TEST_OUTBOX,
      },
    },
  );
}
export async function owner(page: Page, origin: string, verified = true) {
  const a = await actor(page, origin);
  await mutate(page, a.headers, "client/start", {
    name: "Media company " + randomUUID().slice(0, 8),
    acceptTerms: true,
  });
  const context = await (await page.request.get("/api/client/context")).json();
  if (verified) {
    await mutate(page, a.headers, "client/verification", {
      statement: "Local owner test",
      website: null,
    });
    await decide(context.slug);
  }
  const contact = await mutate(page, a.headers, "client/contacts", {
      name: "Press",
      role: "Press",
      email: "press@example.invalid",
    }),
    options = await (
      await page.request.get("/api/client/releases/options")
    ).json();
  let release = await mutate(page, a.headers, "client/releases", {});
  release = await mutate(
    page,
    a.headers,
    "client/releases/" + release.id,
    {
      revision: release.revision,
      title: "Media editor fixture",
      body: Array(50).fill("word").join(" "),
      industries: [options.industries[0].id],
      region: options.regions[0].id,
      contactId: contact.id,
    },
    "PATCH",
  );
  return { ...a, slug: context.slug, id: release.id };
}
export async function addImage(
  page: Page,
  a: { headers: Record<string, string>; id: string },
  alt = "Sample placeholder",
) {
  const current = await (
    await page.request.get("/api/client/releases/" + a.id + "/media")
  ).json();
  const res = await page.request.post(
    "/api/client/releases/" + a.id + "/media",
    {
      headers: a.headers,
      multipart: {
        file: {
          name: "sample.png",
          mimeType: "image/png",
          buffer: await sample(),
        },
        revision: String(current.revision),
        rights: "true",
      },
    },
  );
  expect(res.status()).toBe(201);
  const media = await res.json(),
    image = media.images.at(-1);
  return mutate(
    page,
    a.headers,
    "client/releases/" + a.id + "/media/" + image.id,
    {
      revision: media.revision,
      altText: alt,
      caption: "Saved caption",
      credit: "Local fixture",
    },
    "PATCH",
  );
}
export async function step(page: Page, index: number) {
  await page
    .getByRole("navigation", { name: "Editor steps" })
    .getByRole("button")
    .nth(index)
    .click();
  await expect(page.getByRole("heading", { level: 3 }).first()).toBeFocused();
}
export async function database(
  run: (db: {
    query(
      q: string,
      p?: unknown[],
    ): Promise<{ rows: Record<string, unknown>[] }>;
  }) => Promise<void>,
) {
  const url = new URL(process.env.CLIENT_TEST_DATABASE_URL!);
  expect(url.hostname).toBe("127.0.0.1");
  expect(url.pathname).toMatch(/^\/test_public_/);
  const { Client } = localRequire("../backend/node_modules/pg") as {
    Client: new (o: { connectionString: string }) => {
      connect(): Promise<void>;
      query(
        q: string,
        p?: unknown[],
      ): Promise<{ rows: Record<string, unknown>[] }>;
      end(): Promise<void>;
    };
  };
  const db = new Client({ connectionString: url.href });
  await db.connect();
  try {
    await run(db);
  } finally {
    await db.end();
  }
}
