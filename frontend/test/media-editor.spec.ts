import {expectSubmission} from "./submission";
import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import {
  owner,
  actor,
  mutate,
  decide,
  sample,
  addImage,
  step,
  database,
} from "./media-support";
test.beforeEach(async ({ context, baseURL }) => {
  await context.route("**/*", (r) =>
    new URL(r.request().url()).origin === new URL(baseURL!).origin
      ? r.continue()
      : r.abort(),
  );
});
async function axe(page: import("@playwright/test").Page) {
  expect(
    (
      await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
        .analyze()
    ).violations,
  ).toEqual([]);
  await expect(page.locator('a[href="#"]')).toHaveCount(0);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
}
test("Missing thumbnails keep release details and editor controls readable", async ({page,baseURL}) => {
  const a = await owner(page, baseURL!);
  const media = await addImage(page, a, "A paper plane over the harbour");
  await page.route(media.images[0].variants.thumb.url, route => route.fulfill({status:404}));
  const path = "/publisher/releases/" + a.id;
  await page.goto(path);
  const card = page.locator(".media-item").first();
  await card.scrollIntoViewIfNeeded();
  await expect(card.getByText("Image unavailable", {exact:true})).toBeVisible();
  await expect(card).toContainText("A paper plane over the harbour");
  await page.unroute(media.images[0].variants.thumb.url);
  await card.getByLabel("Original image").setInputFiles({
    name:"original.png", mimeType:"image/png", buffer:await sample(),
  });
  await card.getByRole("button", {name:"Restore original image"}).click();
  await expect(page.getByText("Original image restored.", {exact:true})).toBeVisible();
  await expect(card.locator("img")).toBeVisible();
  await page.route(media.images[0].variants.thumb.url, route => route.fulfill({status:404}));
  await page.goto(path + "/edit");
  const cover = page.getByRole("region", {name:"Featured image", exact:true});
  await expect(cover.getByText("Image unavailable", {exact:true})).toBeVisible();
  await step(page, 2);
  await card.scrollIntoViewIfNeeded();
  await expect(card.getByText("Image unavailable", {exact:true})).toBeVisible();
  await expect(card.getByLabel("Alt text (required before submit)")).toHaveValue("A paper plane over the harbour");
});
test("Image upload requires rights and saved alt text before submission", async ({
  page,
  baseURL,
}) => {
  const a = await owner(page, baseURL!);
  await page.goto("/publisher/releases/" + a.id + "/edit");
  await page.getByRole("button", { name: "Add featured image" }).click();
  const region = page.getByRole("region", {
    name: "Release media",
    exact: true,
  });
  await region.getByLabel("Release image", { exact: true }).setInputFiles({
    name: "fake-gps.jpg",
    mimeType: "image/jpeg",
    buffer: await sample(true),
  });
  await region
    .getByRole("button", { name: "Upload image", exact: true })
    .click();
  await expect(region.getByRole("alert")).toContainText("Confirm image rights");
  await region.getByRole("checkbox").check();
  await region
    .getByRole("button", { name: "Upload image", exact: true })
    .click();
  await expect(region.getByRole("article")).toHaveCount(1);
  await expect(region).toContainText("Release images: 1 of 6");
  await axe(page);
  await step(page, 6);
  await expect(
    page.getByRole("region", { name: "Media summary" }),
  ).toContainText("Alt text is missing");
  await expect(
    page.getByRole("button", { name: "Submit for review", exact: true }),
  ).toBeDisabled();
  await step(page, 2);
  await region
    .getByLabel("Alt text (required before submit)")
    .fill("A local placeholder image");
  await region.getByRole("button", { name: "Save image 1 metadata" }).click();
  await expect(region).toContainText("Media saved.");
  await step(page, 6);
  for (const c of await page
    .getByRole("group", { name: "Required declarations" })
    .getByRole("checkbox")
    .all())
    await c.check();
  await expect(
    page.getByRole("button", { name: "Submit for review", exact: true }),
  ).toBeEnabled();
  await page
    .getByRole("button", { name: "Submit for review", exact: true })
    .click();
  await expectSubmission(page);
});
test("Keyboard gallery order and hero choice persist with the selected social image", async ({
  page,
  baseURL,
}) => {
  const a = await owner(page, baseURL!);
  let data = await addImage(page, a, "First placeholder");
  data = await addImage(page, a, "Second placeholder");
  const second = data.images[1].id;
  await page.goto("/publisher/releases/" + a.id + "/edit");
  await step(page, 2);
  const region = page.getByRole("region", {
    name: "Release media",
    exact: true,
  });
  await region.getByLabel("Use image 2 as featured image for release cards").focus();
  await region.getByLabel("Use image 2 as featured image for release cards").press("Space");
  await expect(region.getByLabel("Use image 2 as featured image for release cards")).toBeChecked();
  await region.getByRole("button", { name: "Move image 2 up" }).focus();
  await region.getByRole("button", { name: "Move image 2 up" }).press("Enter");
  await expect(
    region
      .getByRole("article")
      .first()
      .getByLabel("Alt text (required before submit)"),
  ).toHaveValue("Second placeholder");
  await axe(page);
  await step(page, 5);
  const social = page.getByRole("region", {
    name: "Social image",
    exact: true,
  });
  await expect(social.getByLabel("Social image")).toHaveValue("");
  await social.getByLabel("Social image").selectOption(data.images[0].id);
  await expect(social.getByLabel("Social image")).toHaveValue(
    data.images[0].id,
  );
  await axe(page);
  await page.reload();
  await step(page, 2);
  await expect(
    region
      .getByRole("article")
      .first()
      .getByLabel("Alt text (required before submit)"),
  ).toHaveValue("Second placeholder");
  expect(
    (
      await (
        await page.request.get("/api/client/releases/" + a.id + "/media")
      ).json()
    ).images[0].id,
  ).toBe(second);
  await region.getByRole("button", { name: "Remove image 2" }).click();
  await expect(region.getByRole("article")).toHaveCount(1);
});
test("Video validation preserves unsafe input and saves only a safe external text link", async ({
  page,
  baseURL,
}) => {
  const a = await owner(page, baseURL!);
  await page.goto("/publisher/releases/" + a.id + "/edit");
  await step(page, 2);
  const region = page.getByRole("region", {
      name: "Release media",
      exact: true,
    }),
    input = region.getByLabel("Video link (HTTPS YouTube or Vimeo)");
  await input.fill("https://youtube.com.evil.example/demo");
  await region.getByRole("button", { name: "Save video link" }).click();
  await expect(region.getByRole("alert")).toContainText(
    "HTTPS YouTube or Vimeo",
  );
  await expect(input).toHaveValue("https://youtube.com.evil.example/demo");
  await input.fill("https://youtu.be/local-demo#fragment");
  await region.getByRole("button", { name: "Save video link" }).click();
  await expect(input).toHaveValue("https://youtu.be/local-demo");
  await page.goto("/publisher/releases/" + a.id + "/preview");
  await expect(
    page.getByRole("link", { name: "Video link", exact: true }),
  ).toHaveAttribute("rel", "nofollow noopener noreferrer");
  await expect(page.locator("iframe")).toHaveCount(0);
});
test("Upload HTTP and network failures preserve the selected file and rights without attaching an image", async ({
  page,
  baseURL,
}) => {
  const a = await owner(page, baseURL!);
  await page.goto("/publisher/releases/" + a.id + "/edit");
  await step(page, 2);
  const region = page.getByRole("region", {
      name: "Release media",
      exact: true,
    }),
    input = region.getByLabel("Release image", { exact: true });
  await input.setInputFiles({
    name: "keep-this.png",
    mimeType: "image/png",
    buffer: await sample(),
  });
  await region.getByRole("checkbox").check();
  await page.route("**/api/client/releases/" + a.id + "/media", (r) =>
    r.request().method() === "POST"
      ? r.fulfill({ status: 503, json: { message: "Local test outage" } })
      : r.continue(),
  );
  await region
    .getByRole("button", { name: "Upload image", exact: true })
    .click();
  await expect(region.getByRole("alert")).toContainText("preserved");
  await expect(region.getByRole("article")).toHaveCount(0);
  expect(await input.evaluate((e: HTMLInputElement) => e.files?.[0].name)).toBe(
    "keep-this.png",
  );
  await expect(region.getByRole("checkbox")).toBeChecked();
  await page.unroute("**/api/client/releases/" + a.id + "/media");
  await page.route("**/api/client/releases/" + a.id + "/media", (r) =>
    r.request().method() === "POST" ? r.abort("failed") : r.continue(),
  );
  await region
    .getByRole("button", { name: "Upload image", exact: true })
    .click();
  await expect(region.getByRole("alert")).toContainText("preserved");
  await expect(region.getByRole("checkbox")).toBeChecked();
  expect(await input.evaluate((e: HTMLInputElement) => e.files?.[0].name)).toBe(
    "keep-this.png",
  );
  await expect(region.getByRole("article")).toHaveCount(0);
});
test("Authenticated preview renders saved images and escapes hostile captions and alt text", async ({
  page,
  baseURL,
}) => {
  const a = await owner(page, baseURL!),
    data = await addImage(page, a, "<script>window.mediaLeak=1</script>");
  await mutate(
    page,
    a.headers,
    "client/releases/" + a.id + "/media/" + data.images[0].id,
    {
      revision: data.revision,
      caption: '<img src=x onerror="window.mediaLeak=1">',
    },
    "PATCH",
  );
  await page.goto("/publisher/releases/" + a.id + "/preview");
  await expect(page.getByRole("note")).toContainText("Preview - not published");
  const article = page.getByRole("article", {
    name: "Media editor fixture",
    exact: true,
  });
  await expect(article.locator("img")).toHaveCount(1);
  await expect(article.locator("img")).toHaveAttribute(
    "alt",
    "<script>window.mediaLeak=1</script>",
  );
  await expect(article.locator("figcaption")).toContainText("<img src=x");
  expect(
    await page.evaluate(() =>
      Object.prototype.hasOwnProperty.call(window, "mediaLeak"),
    ),
  ).toBe(false);
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
    "content",
    /noindex/,
  );
  await axe(page);
  const release = await (
    await page.request.get("/api/client/releases/" + a.id)
  ).json();
  expect(
    (await page.request.get("/press-releases/" + release.slug)).status(),
  ).toBe(404);
});
test("Owner logo controls require rights and show the logo only on an eligible public newsroom", async ({
  page,
  baseURL,
}) => {
  const a = await owner(page, baseURL!, false);
  await page.goto("/publisher/newsroom");
  const region = page.getByRole("region", {
    name: "Organisation logo",
    exact: true,
  });
  await region.getByLabel("Logo image", { exact: true }).setInputFiles({
    name: "logo-gps.jpg",
    mimeType: "image/jpeg",
    buffer: await sample(true),
  });
  await region
    .getByRole("button", { name: "Upload logo", exact: true })
    .click();
  await expect(region.getByRole("alert")).toContainText(
    "Confirm logo image rights",
  );
  await region.getByRole("checkbox").check();
  await region
    .getByRole("button", { name: "Upload logo", exact: true })
    .click();
  await expect(region.locator("img")).toHaveCount(1);
  await axe(page);
  expect((await page.request.get("/newsroom/" + a.slug)).status()).toBe(404);
  await mutate(page, a.headers, "client/verification", {
    statement: "Local logo authority",
    website: null,
  });
  await decide(a.slug);
  await page.getByLabel("Activate newsroom").check();
  await page
    .getByRole("button", { name: "Save newsroom", exact: true })
    .click();
  await expect(page.getByRole("main").getByRole("status")).toContainText(
    "saved",
  );
  await page.goto("/newsroom/" + a.slug);
  await expect(page.getByRole("img", { name: / logo$/ })).toBeVisible();
  await page.goto("/publisher/newsroom");
  await page
    .getByRole("region", { name: "Organisation logo", exact: true })
    .getByRole("button", { name: "Remove logo" })
    .click();
  await expect(
    page.getByRole("region", { name: "Organisation logo", exact: true }),
  ).toContainText("Logo removed.");
  expect(
    (await (await page.request.get("/api/client/context")).json()).status,
  ).toBe("verified");
  await page.goto("/newsroom/" + a.slug);
  await expect(page.locator("img.newsroom-logo")).toHaveCount(0);
});
test("Contributor can edit release images but cannot access logo controls", async ({
  page,
  browser,
  baseURL,
}) => {
  const a = await owner(page, baseURL!);
  const context = await browser.newContext({ baseURL }),
    other = await context.newPage();
  try {
    const b = await actor(other, baseURL!);
    await database(async (db) => {
      await db.query(
        'INSERT INTO organisation_membership("organisationId","userId",role) SELECT o.id,u.id,\'client_contributor\' FROM organisation o CROSS JOIN auth_user u WHERE o.slug=$1 AND u.email=$2',
        [a.slug, b.email],
      );
    });
    await other.goto("/publisher/releases/" + a.id + "/edit");
    await step(other, 2);
    const region = other.getByRole("region", {
      name: "Release media",
      exact: true,
    });
    await region.getByLabel("Release image", { exact: true }).setInputFiles({
      name: "contributor.png",
      mimeType: "image/png",
      buffer: await sample(),
    });
    await region.getByRole("checkbox").check();
    await region
      .getByRole("button", { name: "Upload image", exact: true })
      .click();
    await expect(region.getByRole("article")).toHaveCount(1);
    await other.goto("/publisher/newsroom");
    await expect(other).toHaveURL("/publisher");
    await expect(other.getByLabel("Logo image", { exact: true })).toHaveCount(
      0,
    );
    expect(
      (
        await other.request.delete("/api/client/logo", {
          headers: b.headers,
          data: {},
        })
      ).status(),
    ).toBe(403);
  } finally {
    await context.close();
  }
});
test("Duplicate confirmation states that images are not copied and creates an image-free draft", async ({
  page,
  baseURL,
}) => {
  const a = await owner(page, baseURL!);
  await addImage(page, a);
  await page.goto("/publisher/releases/" + a.id);
  await expect(
    page
      .getByRole("main")
      .getByText("Images are not copied. Add images to the new draft.", {
        exact: true,
      }),
  ).toBeVisible();
  page.once("dialog", async (d) => {
    expect(d.message()).toContain(
      "Images are not copied. Add images to the new draft.",
    );
    await d.accept();
  });
  await page
    .getByRole("button", { name: "Duplicate as draft", exact: true })
    .click();
  await expect(page).toHaveURL(/\/edit$/);
  const slug = new URL(page.url()).pathname.split("/")[3];
  const {id} = await (await page.request.get("/api/client/releases/"+slug)).json();
  expect(id).not.toBe(a.id);
  expect(
    (
      await (
        await page.request.get("/api/client/releases/" + id + "/media")
      ).json()
    ).images,
  ).toEqual([]);
});
