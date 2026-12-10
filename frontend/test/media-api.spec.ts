import { test, expect } from "@playwright/test";
import { randomUUID, randomBytes } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { createRequire } from "node:module";
const localRequire = createRequire(join(process.cwd(), "package.json"));
const sharp = localRequire("../backend/node_modules/sharp") as (
  input:
    | Buffer
    | {
        create: {
          width: number;
          height: number;
          channels: 3;
          background: string;
        };
      },
) => {
  png(): { toBuffer(): Promise<Buffer> };
  metadata(): Promise<{ width?: number; height?: number; exif?: Buffer }>;
};

test("same-origin multipart proxy preserves processed image bytes and private response headers", async ({
  page,
  baseURL,
}) => {
  const email = randomUUID() + "@example.invalid",
    password = randomBytes(24).toString("base64url"),
    origin = baseURL!;
  const api = page.request;
  expect(
    (
      await api.post("/api/auth/register", {
        headers: { Origin: origin },
        data: { name: "Media proxy reader", email, password },
      })
    ).status(),
  ).toBe(202);
  const mail = readdirSync(process.env.READER_TEST_OUTBOX!)
    .map((n) =>
      JSON.parse(
        readFileSync(join(process.env.READER_TEST_OUTBOX!, n), "utf8"),
      ),
    )
    .find((m) => m.to === email && m.purpose === "verify_email");
  expect(mail).toBeDefined();
  expect(
    (
      await api.post("/api/auth/verify-email", {
        headers: { Origin: origin },
        data: { token: new URL(mail.url).hash.slice(1) },
      })
    ).status(),
  ).toBe(204);
  const login = await api.post("/api/auth/login", {
    headers: { Origin: origin },
    data: { email, password },
  });
  expect(login.status()).toBe(200);
  const csrf = (await login.json()).csrfToken,
    headers = { Origin: origin, "X-CSRF-Token": csrf };
  expect(
    (
      await api.post("/api/client/start", {
        headers,
        data: { name: "Proxy media test", acceptTerms: true },
      })
    ).status(),
  ).toBe(201);
  const created = await api.post("/api/client/releases", { headers, data: {} });
  expect(created.status()).toBe(201);
  const release = await created.json();
  const bytes = await sharp({
    create: { width: 640, height: 400, channels: 3, background: "navy" },
  })
    .png()
    .toBuffer();
  const uploaded = await api.post(
    "/api/client/releases/" + release.id + "/media",
    {
      headers,
      multipart: {
        revision: "0",
        rights: "true",
        file: {
          name: "../../ignored.jpg",
          mimeType: "text/html",
          buffer: bytes,
        },
      },
    },
  );
  expect(uploaded.status()).toBe(201);
  const state = await uploaded.json();
  expect(state.images).toHaveLength(1);
  const image = await api.get(state.images[0].variants.hero.url);
  expect(image.status()).toBe(200);
  expect(image.headers()["content-type"]).toBe("image/webp");
  expect(image.headers()["cache-control"]).toContain("no-store");
  expect(image.headers()["x-content-type-options"]).toBe("nosniff");
  expect(image.headers()["content-security-policy"]).toBe(
    "default-src 'none'; sandbox",
  );
  const parsed = await sharp(await image.body()).metadata();
  expect(parsed.width).toBe(640);
  expect(parsed.height).toBe(400);
  expect(parsed.exif).toBeUndefined();
  const signedOut = await page.context().browser()!.newContext({ baseURL });
  try {
    expect(
      (await signedOut.request.get(state.images[0].variants.hero.url)).status(),
    ).toBe(401);
  } finally {
    await signedOut.close();
  }
});
