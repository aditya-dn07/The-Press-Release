import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { owner, actor, mutate, addImage, database } from "./media-support";
async function axe(page: Page) {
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
async function link(
  page: Page,
  a: { id: string; headers: Record<string, string> },
) {
  return mutate(page, a.headers, "client/releases/" + a.id + "/shares", {});
}
test.beforeEach(async ({ context, baseURL }) => {
  await context.route("**/*", (route) =>
    new URL(route.request().url()).origin === new URL(baseURL!).origin
      ? route.continue()
      : route.abort(),
  );
});
test("Owner sees and copies a one-time share URL; reload retains only link metadata", async ({
  page,
  context,
  baseURL,
}) => {
  const a = await owner(page, baseURL!, false);
  let sharesAvailable = false;
  await page.route(`**/api/client/releases/${a.id}/shares`, route =>
    sharesAvailable ? route.fallback() : route.fulfill({ status: 503 }));
  await page.goto("/publisher/releases/" + a.id);
  const current = await (await page.request.get("/api/client/releases/"+a.id)).json();
  const panel = page.getByRole("region", {
    name: "Share preview link",
    exact: true,
  });
  await expect(panel.getByRole("alert")).toHaveText("Share links unavailable. Please retry.");
  await expect(panel.getByText("Loading share links…")).toHaveCount(0);
  sharesAvailable = true;
  await panel.getByRole("button", { name: "Retry share links" }).click();
  await expect(panel.getByText("No share preview links.")).toBeVisible();
  await expect(panel.getByRole("alert")).toHaveCount(0);
  await axe(page);
  await expect(panel.getByLabel("Share link expiry")).toHaveValue("72");
  await panel
    .getByRole("button", { name: "Create share link", exact: true })
    .click();
  const field = panel.getByLabel("One-time share URL");
  await expect(field).toBeVisible();
  const url = await field.inputValue();
  expect(url).toMatch(new RegExp("/preview/[A-Za-z0-9_-]{43}$"));
  await expect(panel).toContainText(
    "This link will not be shown again. Anyone with the link can view the current draft until it expires or you revoke it. Contact details and boilerplate are not shown.",
  );
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await panel.getByRole("button", { name: "Copy share link" }).click();
  await expect(panel).toContainText("Copied");
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(url);
  await axe(page);
  await page.getByRole("link", { name: "Releases", exact: true }).click();
  await expect(page).toHaveURL(baseURL+'/publisher/releases');
  await expect(page.getByRole('heading',{name:'Organisation releases',exact:true})).toBeVisible();
  await page.goBack();
  await expect(page).toHaveURL(baseURL+'/publisher/releases/'+current.slug);
  await expect(panel).toBeVisible();
  await expect(panel.getByLabel("One-time share URL")).toHaveCount(0);
  await page.reload();
  await expect(panel.getByLabel("One-time share URL")).toHaveCount(0);
  await expect(panel).toContainText("Active");
  await expect(panel).toContainText("Never");
});
test("Signed-out share page renders current media safely with minimal layout and no private contact data", async ({
  page,
  browser,
  baseURL,
}) => {
  const a = await owner(page, baseURL!, false),
    state = await addImage(page, a, "<script>window.shareAlt=1</script>");
  await mutate(
    page,
    a.headers,
    "client/releases/" + a.id + "/media/" + state.images[0].id,
    {
      revision: state.revision,
      caption: '<img src=x onerror="window.shareCaption=1">',
    },
    "PATCH",
  );
  const current = await (
    await page.request.get("/api/client/releases/" + a.id)
  ).json();
  await mutate(
    page,
    a.headers,
    "client/releases/" + a.id,
    {
      revision: current.revision,
      boilerplate: "PRIVATE BOILERPLATE SENTINEL",
      byline: "Local author",
      location: "Auckland",
    },
    "PATCH",
  );
  const created = await link(page, a),
    context = await browser.newContext({ viewport: page.viewportSize()! });
  const guest = await context.newPage(),
    remote: string[] = [],
    auth: string[] = [];
  guest.on("request", (r) => {
    if (new URL(r.url()).origin !== new URL(baseURL!).origin)
      remote.push(r.url());
    if (r.url().includes("/api/me")) auth.push(r.url());
  });
  try {
    const response = await guest.goto(baseURL + "/preview/" + created.token);
    expect(response?.status()).toBe(200);
    expect(response?.headers()["cache-control"]).toBe("no-store");
    expect(response?.headers()["x-robots-tag"]).toBe("noindex, nofollow");
    expect(response?.headers()["referrer-policy"]).toBe("no-referrer");
    await expect(
      guest.getByText("Preview - not published", { exact: true }),
    ).toBeVisible();
    await expect(guest.locator('meta[name="robots"]')).toHaveAttribute(
      "content",
      /noindex/,
    );
    await expect(guest.getByRole("navigation")).toHaveCount(0);
    await expect(guest.getByRole("button")).toHaveCount(0);
    await expect(guest.getByRole("main")).not.toContainText(
      "PRIVATE BOILERPLATE SENTINEL",
    );
    await expect(guest.getByRole("main")).not.toContainText(
      "press@example.invalid",
    );
    const image = guest
      .getByRole("article", { name: "Media editor fixture" })
      .locator("img");
    await expect(image).toHaveCount(1);
    await expect
      .poll(() => image.evaluate((e: HTMLImageElement) => e.naturalWidth))
      .toBeGreaterThan(0);
    await expect(image).toHaveAttribute(
      "alt",
      "<script>window.shareAlt=1</script>",
    );
    await expect(guest.getByRole("article")).toContainText(
      '<img src=x onerror="window.shareCaption=1">',
    );
    expect(
      await guest.evaluate(
        () =>
          Object.hasOwn(window, "shareAlt") ||
          Object.hasOwn(window, "shareCaption"),
      ),
    ).toBe(false);
    await axe(guest);
    const updated = await (
      await page.request.get("/api/client/releases/" + a.id)
    ).json();
    await mutate(
      page,
      a.headers,
      "client/releases/" + a.id,
      { revision: updated.revision, title: "Current working copy appears" },
      "PATCH",
    );
    await guest.reload();
    await expect(guest.getByRole("heading", { level: 1 })).toHaveText(
      "Current working copy appears",
    );
    expect(remote).toEqual([]);
    expect(auth).toEqual([]);
  } finally {
    await context.close();
  }
});
test("Revocation is server-confirmed and the signed-out reload returns a token-free generic 404", async ({
  page,
  browser,
  baseURL,
}) => {
  const a = await owner(page, baseURL!, false),
    created = await link(page, a),
    context = await browser.newContext();
  const guest = await context.newPage();
  try {
    expect(
      (await guest.goto(baseURL + "/preview/" + created.token))?.status(),
    ).toBe(200);
    await page.goto("/publisher/releases/" + a.id);
    const panel = page.getByRole("region", {
      name: "Share preview link",
      exact: true,
    });
    page.once("dialog", (d) => d.accept());
    await panel
      .getByRole("button", { name: "Revoke link", exact: true })
      .click();
    await expect(panel).toContainText("Share link revoked.");
    const response = await guest.reload();
    expect(response?.status()).toBe(404);
    expect(await response!.text()).not.toContain(created.token);
    expect(JSON.parse(await response!.text())).toEqual({
      code: "not_found",
      message: "Resource unavailable",
    });
  } finally {
    await context.close();
  }
});
test("Expired share links return the same generic 404 with no token echo", async ({
  page,
  baseURL,
}) => {
  const a = await owner(page, baseURL!, false),
    created = await link(page, a);
  await database(async (db) => {
    await db.query(
      'UPDATE "ReleaseShareLink" SET "expiresAt"=clock_timestamp()-interval \'1 second\' WHERE "releaseId"=$1',
      [a.id],
    );
  });
  const response = await page.request.get("/preview/" + created.token);
  expect(response.status()).toBe(404);
  const text = await response.text();
  expect(text).not.toContain(created.token);
  expect(JSON.parse(text)).toEqual({
    code: "not_found",
    message: "Resource unavailable",
  });
});
test("Contributor manages only their own share links on an unverified organisation draft", async ({
  page,
  browser,
  baseURL,
}) => {
  const a = await owner(page, baseURL!, false),
    other = await link(page, a),
    context = await browser.newContext();
  const contributor = await context.newPage();
  try {
    const b = await actor(contributor, baseURL!);
    await database(async (db) => {
      await db.query(
        'INSERT INTO organisation_membership("organisationId","userId",role) SELECT o.id,u.id,\'client_contributor\' FROM organisation o,auth_user u WHERE o.slug=$1 AND u.email=$2',
        [a.slug, b.email],
      );
    });
    const mine = await link(contributor, { id: a.id, headers: b.headers });
    expect(mine.token).toBeTruthy();
    const links = await (
        await contributor.request.get(
          "/api/client/releases/" + a.id + "/shares",
        )
      ).json(),
      ownerLink = links.items.find((x: { canRevoke: boolean }) => !x.canRevoke);
    expect(ownerLink).toBeTruthy();
    const forbidden = await contributor.request.post(
      "/api/client/releases/" + a.id + "/shares/" + ownerLink.id + "/revoke",
      { headers: b.headers, data: {} },
    );
    expect(forbidden.status()).toBe(404);
    await contributor.goto("/publisher/releases/" + a.id);
    const panel = contributor.getByRole("region", {
      name: "Share preview link",
      exact: true,
    });
    await expect(
      panel.getByRole("button", { name: "Revoke link", exact: true }),
    ).toHaveCount(1);
    contributor.once("dialog", (d) => d.accept());
    await panel
      .getByRole("button", { name: "Revoke link", exact: true })
      .click();
    await expect(panel).toContainText("Share link revoked.");
    expect((await page.request.get("/preview/" + other.token)).status()).toBe(
      200,
    );
    expect((await page.request.get("/preview/" + mine.token)).status()).toBe(
      404,
    );
  } finally {
    await context.close();
  }
});
test("Three-link cap and ineligible-status explanation appear without exposing share URLs in discovery", async ({
  page,
  baseURL,
}) => {
  const a = await owner(page, baseURL!, false),
    links = [];
  for (let i = 0; i < 3; i++) links.push(await link(page, a));
  await page.goto("/publisher/releases/" + a.id);
  const panel = page.getByRole("region", {
    name: "Share preview link",
    exact: true,
  });
  await expect(panel).toContainText("Three active links already exist.");
  await expect(
    panel.getByRole("button", { name: "Create share link", exact: true }),
  ).toHaveCount(0);
  await database(async (db) => {
    await db.query("UPDATE \"Release\" SET status='Approved' WHERE id=$1", [
      a.id,
    ]);
  });
  await page.reload();
  await expect(panel).toContainText(
    "Share links are inactive for this release status.",
  );
  await expect(
    panel.getByRole("button", { name: "Create share link", exact: true }),
  ).toHaveCount(0);
  for (const path of [
    "/sitemap.xml",
    "/feed.xml",
    "/press-releases?q=Media%20editor%20fixture",
  ]) {
    const response = await page.request.get(path);
    expect(response.ok()).toBe(true);
    const body = await response.text();
    for (const link of links)
      expect(body).not.toContain("/preview/" + link.token);
  }
  await axe(page);
});
