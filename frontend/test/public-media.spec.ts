import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { createRequire } from "node:module";
import { join } from "node:path";
const localRequire = createRequire(join(process.cwd(), "package.json"));
test.beforeEach(async ({ context, baseURL }) => {
  await context.route("**/*", (r) =>
    new URL(r.request().url()).origin === new URL(baseURL!).origin
      ? r.continue()
      : r.abort(),
  );
});
test("Published demo article exposes local image metadata and resolves its social URL through the proxy", async ({
  page,
}) => {
  const remote: string[] = [];
  page.on("request", (r) => {
    if (
      new URL(r.url()).origin !== new URL(page.url()).origin &&
      page.url() !== "about:blank"
    )
      remote.push(r.url());
  });
  await page.goto("/press-releases/demo-bulletin-01");
  await expect(
    page.getByText("Demo content", { exact: true }).first(),
  ).toBeVisible();
  const hero = page
    .getByRole("article", { name: /Workshop programme/ })
    .locator("img.release-image");
  await expect(hero).toHaveAttribute("alt", /placeholder/i);
  await expect(hero).toHaveAttribute("width", "640");
  await expect(hero).toHaveAttribute("height", "400");
  await expect(hero).toHaveAttribute("loading", "eager");
  await expect(hero).toHaveAttribute("decoding", "async");
  const url = await page
    .locator('meta[property="og:image"]')
    .getAttribute("content");
  expect(url).toBeTruthy();
  await expect(page.locator('meta[name="twitter:image"]')).toHaveAttribute(
    "content",
    url!,
  );
  await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute(
    "content",
    "summary_large_image",
  );
  await expect(page.locator('meta[property="og:image:alt"]')).toHaveAttribute(
    "content",
    /placeholder/i,
  );
  expect(
    JSON.parse(
      await page.locator('script[data-story][type="application/ld+json"]').innerHTML(),
    ).image,
  ).toBe(url);
  const media = await page.request.get(url!);
  expect(media.status()).toBe(200);
  expect(media.headers()["content-type"]).toBe("image/webp");
  expect(media.headers()["cache-control"]).toBe("public, max-age=0, must-revalidate");
  expect(media.headers()["x-content-type-options"]).toBe("nosniff");
  expect(media.headers()["content-security-policy"]).toBe(
    "default-src 'none'; sandbox",
  );
  expect(
    (
      await page.request.get(url!, {
        headers: { "If-None-Match": media.headers().etag },
      })
    ).status(),
  ).toBe(304);
  expect(
    (
      await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
        .analyze()
    ).violations,
  ).toEqual([]);
  await expect(page.locator('a[href="#"]')).toHaveCount(0);
  expect(remote).toEqual([]);
});
test("Published article without images emits a summary card and no image metadata", async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/press-releases/demo-bulletin-36");
  await expect(page.locator('meta[property="og:image"]')).toHaveCount(0);
  await expect(page.locator('meta[name="twitter:image"]')).toHaveCount(0);
  await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute(
    "content",
    "summary",
  );
  expect(
    JSON.parse(
      await page.locator('script[data-story][type="application/ld+json"]').innerHTML(),
    ).image,
  ).toBeUndefined();
  await expect(page.locator("article.story .press-placeholder")).toBeVisible();
  await expect(page.locator("article.story .rich-copy")).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
  const tools = page.locator(".story-tools");
  await expect(tools.locator("[data-save]")).toBeVisible();
  await expect(tools.locator("p[role=status]")).toBeHidden();
  const actions = tools.locator(".story-actions :is(a, button)");
  await expect(actions).toHaveCount(3);
  for (const action of await actions.all()) {
    await expect(action).toHaveCSS("border-top-style", "solid");
    await expect(action).toHaveCSS("min-height", "44px");
  }
});
test("A missing release image leaves the article and its links readable", async ({page}) => {
  await page.route("**/api/public/media/**", route => route.fulfill({ status: 404 }));
  await page.goto("/press-releases/demo-bulletin-01");
  await expect(page.locator("article.story .release-image-alt").first()).toContainText(/placeholder/i);
  await page.goto("/press-releases?q=Workshop");
  const card = page.locator(".press-card").filter({has:page.locator('[data-release="demo-bulletin-01"]')});
  await card.scrollIntoViewIfNeeded();
  await expect(card.locator(".press-placeholder")).toBeVisible();
  await expect(card.getByRole("link")).toBeVisible();
});
test("Archive cards use local hero thumbs and retain the neutral fallback for image-free releases", async ({
  page,
}) => {
  await page.goto("/press-releases?q=Workshop");
  const cards = page.locator(".press-grid").first();
  // Next reassigns img.src after hydration when an error handler is present.
  // Check the resolved URL and the decoded image, including lazy thumbnails.
  const thumbnail = cards.locator("img.card-image").first();
  await thumbnail.scrollIntoViewIfNeeded();
  const url = new URL(await thumbnail.evaluate((img: HTMLImageElement) => img.src));
  expect(url.origin).toBe(new URL(page.url()).origin);
  expect(url.pathname).toMatch(/^\/api\/public\/media\/[\w-]+\/thumb$/);
  await thumbnail.evaluate((img: HTMLImageElement) => img.decode());
  await expect(cards.locator("img.card-image").first()).toHaveAttribute(
    "loading",
    "lazy",
  );
  await expect(cards.locator("img.card-image").first()).toHaveAttribute(
    "decoding",
    "async",
  );
  await expect(cards.locator(".press-placeholder").first()).toBeVisible();
  await expect(page.locator('a[href="#"]')).toHaveCount(0);
});
test("Published video is an escaped external text link with no iframe or third-party request", async ({
  page,
}) => {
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
    const row = (
      await db.query(
        'SELECT v.* FROM "Release" r JOIN "ReleaseVersion" v ON v.id=r."publishedVersionId" WHERE r.slug=$1',
        ["demo-bulletin-01"],
      )
    ).rows[0];
    const snapshot = row.snapshot as { media: Record<string, unknown> };
    snapshot.media.videoUrl = "https://youtu.be/local-demo";
    const version = (
      await db.query(
        'INSERT INTO "ReleaseVersion"(number,snapshot,"releaseId","organisationId","submittedById") VALUES ($1,$2,$3,$4,$5) RETURNING id',
        [
          Number(row.number) + 1,
          snapshot,
          row.releaseId,
          row.organisationId,
          row.submittedById,
        ],
      )
    ).rows[0];
    await db.query(
      'INSERT INTO "VersionMedia"("organisationId","releaseId","versionId","assetId") SELECT "organisationId","releaseId",$1,"assetId" FROM "VersionMedia" WHERE "versionId"=$2',
      [version.id, row.id],
    );
    await db.query('UPDATE "Release" SET "publishedVersionId"=$1 WHERE id=$2', [
      version.id,
      row.releaseId,
    ]);
  } finally {
    await db.end();
  }
  const remote: string[] = [];
  page.on("request", (r) => {
    if (
      !r.url().startsWith(new URL(page.url()).origin) &&
      page.url() !== "about:blank"
    )
      remote.push(r.url());
  });
  await page.goto("/press-releases/demo-bulletin-01");
  await expect(
    page.getByRole("link", { name: "Video link", exact: true }),
  ).toHaveAttribute("href", "https://youtu.be/local-demo");
  await expect(
    page.getByRole("link", { name: "Video link", exact: true }),
  ).toHaveAttribute("rel", "nofollow noopener noreferrer");
  await expect(page.locator("iframe")).toHaveCount(0);
  expect(remote).toEqual([]);
});
