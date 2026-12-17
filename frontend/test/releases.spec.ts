import { test, expect, type Page } from "@playwright/test";
import { randomUUID, randomBytes } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";
import AxeBuilder from "@axe-core/playwright";
const localRequire = createRequire(join(process.cwd(), "package.json"));
const password = randomBytes(24).toString("base64url");
const story = Array(70).fill("research").join(" ");
function mail(email: string, purpose: string) {
  return readdirSync(process.env.READER_TEST_OUTBOX!)
    .map((n) =>
      JSON.parse(
        readFileSync(join(process.env.READER_TEST_OUTBOX!, n), "utf8"),
      ),
    )
    .filter((m) => m.to === email && m.purpose === purpose)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];
}
async function account(page: Page, email = randomUUID() + "@example.invalid") {
  await page.goto("/register");
  await page.getByLabel("Display name").fill("Release Reader");
  await page.getByLabel("Email", { exact: true }).fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Register", exact: true }).click();
  await expect(page.getByRole("main").getByRole("status")).toContainText(
    "verification link",
  );
  await page.goto(
    "/verify-email#" + new URL(mail(email, "verify_email").url).hash.slice(1),
  );
  await page.getByRole("button", { name: "Verify email", exact: true }).click();
  await expect(page.getByRole("main").getByRole("status")).toContainText(
    "verified",
  );
  await page.goto("/publisher/login?returnTo=/publisher");
  await page.getByLabel("Email", { exact: true }).fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Log in", exact: true }).click();
  await expect(page).toHaveURL("/publisher/start");
  return email;
}
async function mutation(
  page: Page,
  path: string,
  body: unknown,
  method = "POST",
) {
  const me = await (await page.request.get("/api/me")).json();
  const r = await page.request.fetch("/api/" + path, {
    method,
    headers: {
      Origin: new URL(page.url()).origin,
      "X-CSRF-Token": me.csrfToken,
    },
    data: body,
  });
  expect(r.ok()).toBe(true);
  const text = await r.text();
  return text ? JSON.parse(text) : undefined;
}
async function setup(page: Page, verified = true) {
  await account(page);
  await page
    .getByLabel("Display name", { exact: true })
    .fill("Release test organisation " + randomUUID().slice(0, 8));
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Create organisation" }).click();
  await expect(page).toHaveURL("/publisher");
  const context = await (await page.request.get("/api/client/context")).json();
  if (verified) {
    await mutation(page, "client/verification", {
      statement: "Authorised owner test",
      website: null,
    });
    execFileSync(
      process.execPath,
      [
        "dist/client/dev-decide.js",
        context.slug,
        "--decision",
        "verified",
        "--note",
        "Release browser fixture",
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
          FRONTEND_URL: new URL(page.url()).origin,
          COOKIE_SECURE: "false",
          MAIL_TRANSPORT: "local-outbox",
          AUTH_SECRET: randomBytes(48).toString("base64url"),
          MFA_ENCRYPTION_KEY: randomBytes(32).toString("base64url"),
          TEST_OUTBOX_DIRECTORY: process.env.READER_TEST_OUTBOX,
        },
      },
    );
  }
  await mutation(page, "client/contacts", {
    name: "Press contact",
    role: "Communications",
    email: "contact@example.invalid",
  });
  return context;
}
async function axe(page: Page) {
  expect(
    (
      await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
        .analyze()
    ).violations.map((v) => v.id),
  ).toEqual([]);
  await expect(page.locator('a[href="#"]')).toHaveCount(0);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
}
async function step(page: Page, n: number) {
  const button = page
    .getByRole("navigation", { name: "Editor steps" })
    .getByRole("button")
    .nth(n);
  await button.focus();
  await button.press("Enter");
  await expect(button).toHaveAttribute("aria-current", "step");
  await expect(page.getByRole("heading", { level: 3 }).first()).toBeFocused();
}
async function saved(page: Page) {
  await page.getByRole("button", { name: "Save draft", exact: true }).click();
  await expect(page.getByRole("status")).toContainText("Saved");
}
async function create(page: Page) {
  await page.goto("/publisher/releases/new");
  await axe(page);
  await page.getByRole("button", { name: "Create draft", exact: true }).click();
  await expect(page).toHaveURL(/\/edit$/);
  const slug=new URL(page.url()).pathname.split("/")[3];
  const release=await (await page.request.get("/api/client/releases/"+slug)).json();
  expect(release.slug).toBe(slug);
  return release.id as string;
}
test.use({ actionTimeout: 15000, navigationTimeout: 20000 });
test.beforeEach(async ({ context, baseURL }) => {
  const origin = new URL(baseURL!).origin;
  await context.route("**/*", (r) =>
    new URL(r.request().url()).origin === origin ? r.continue() : r.abort(),
  );
});
test("Owner and Contributor draft lifecycle, every step, preview, immutable submission and resubmission", async ({
  page,
  browser,
  baseURL,
}) => {
  test.setTimeout(240000);
  await setup(page);
  const contributor = randomUUID() + "@example.invalid";
  await mutation(page, "client/invitations", { email: contributor });
  const invite = mail(contributor, "contributor_invite").url;
  const other = await browser.newContext({ baseURL }),
    second = await other.newPage();
  try {
    await account(second, contributor);
    await second.goto(new URL(invite).pathname + new URL(invite).hash);
    await second
      .getByRole("button", { name: "Accept Contributor invitation" })
      .click();
    await expect(second).toHaveURL("/publisher");
    await page.goto("/publisher/releases");
    await expect(
      page.getByText("No releases match these filters."),
    ).toBeVisible();
    await axe(page);
    const id = await create(page);
    await page
      .getByLabel("Headline", { exact: true })
      .fill("Community research briefing");
    await page
      .getByLabel("Summary", { exact: true })
      .fill("An update from a local research team.");
    await saved(page);
    await expect(page).toHaveURL(/-community-research-briefing\/edit$/);
    await step(page, 1);
    await page.getByLabel("Story body").fill(story);
    await page
      .getByLabel("Company contact")
      .selectOption({ label: "Press contact" });
    await saved(page);
    await step(page, 3);
    await page.getByLabel("Technology", { exact: true }).check();
    await page
      .getByLabel("Region", { exact: true })
      .selectOption({ label: "Auckland" });
    await page
      .getByLabel("Tags (comma separated, up to ten)")
      .fill("Research Update,LOCAL");
    await saved(page);
    await expect(
      page.getByLabel("Tags (comma separated, up to ten)"),
    ).toHaveValue("research-update,local");
    console.info("Contributor edits existing draft");
    await second.goto("/publisher/releases/" + id + "/edit");
    await step(second, 0);
    await second
      .getByLabel("Byline", { exact: true })
      .fill("Contributor author");
    await saved(second);
    await step(second, 6);
    for (const name of ["Submit for review", "Recall to draft", "Delete draft"])
      await expect(
        second.getByRole("button", { name, exact: true }),
      ).toHaveCount(0);
    await second.goto("/publisher/releases/" + id);
    await expect(
      second.getByRole("button", { name: "Delete draft", exact: true }),
    ).toHaveCount(0);
    console.info("Owner reload and step accessibility");
    await page.reload();
    await expect(page.getByLabel("Byline", { exact: true })).toHaveValue(
      "Contributor author",
    );
    for (let n = 0; n < 7; n++) {
      await step(page, n);
      await axe(page);
    }
    await page.goto("/publisher/releases/" + id + "/preview");
    await expect(
      page.getByRole("note").filter({ hasText: "Preview - not published" }),
    ).toBeVisible();
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
      "content",
      /noindex/,
    );
    expect(
      (await page.request.get("/publisher/releases/" + id + "/preview")).headers()[
        "cache-control"
      ],
    ).toContain("no-store");
    await axe(page);
    const r = await (
      await page.request.get("/api/client/releases/" + id)
    ).json();
    expect((await page.request.get("/press-releases/" + r.slug)).status()).toBe(
      404,
    );
    await page.goto("/publisher/releases/" + id + "/edit");
    await step(page, 6);
    for (const checkbox of await page
      .getByRole("group", {
        name: "Required declarations",
      })
      .getByRole("checkbox")
      .all())
      await checkbox.check();
    await page
      .getByRole("button", { name: "Submit for review", exact: true })
      .click();
    await expect(page.getByRole("status")).toContainText(
      "Server confirmed Submitted",
    );
    await second.goto("/publisher/releases/" + id);
    await expect(
      second.getByRole("button", { name: "Recall to draft", exact: true }),
    ).toHaveCount(0);
    await expect(
      second.getByRole("button", { name: "Delete draft", exact: true }),
    ).toHaveCount(0);
    await expect(
      page.getByRole("button", { name: "Save draft", exact: true }),
    ).toBeDisabled();
    await page.goto("/publisher/releases?status=Submitted&q=Community");
    await expect(
      page.getByRole("link", {
        name: "Community research briefing",
        exact: true,
      }),
    ).toBeVisible();
    await page.goto("/publisher");
    expect(
      (await (await page.request.get("/api/client/dashboard")).json())
        .releaseCounts.Submitted,
    ).toBe(1);
    await page.goto("/publisher/releases/" + id);
    await expect(page).toHaveURL("/publisher/releases/" + r.slug);
    await expect(page.getByRole("button", { name: "Recall to draft" })).toBeVisible();
    await axe(page);
    await page.getByRole("button", { name: "Recall to draft" }).click();
    await expect(page.getByRole("status")).toContainText(
      "Server confirmed Draft",
    );
    await page.getByRole("link", { name: "Edit release", exact: true }).click();
    await page.getByLabel("Summary", { exact: true }).fill("Revised summary.");
    await saved(page);
    await step(page, 6);
    for (const c of await page
      .getByRole("group", {
        name: "Required declarations",
      })
      .getByRole("checkbox")
      .all())
      await c.check();
    await page
      .getByRole("button", { name: "Submit for review", exact: true })
      .click();
    await expect(page.getByRole("status")).toContainText(
      "Server confirmed Submitted",
    );
    // Fixture-only state setup. The application has no client/dev route for reviewer transitions.
    const { Client } = localRequire("../backend/node_modules/pg") as {
      Client: new (o: { connectionString: string }) => {
        connect(): Promise<void>;
        query(q: string, p: unknown[]): Promise<unknown>;
        end(): Promise<void>;
      };
    };
    const url = new URL(process.env.CLIENT_TEST_DATABASE_URL!);
    expect(url.hostname).toBe("127.0.0.1");
    expect(url.pathname).toMatch(/^\/test_public_/);
    const db = new Client({ connectionString: url.href });
    await db.connect();
    try {
      await db.query('UPDATE "Release" SET status=$1 WHERE id=$2', [
        "Changes Requested",
        id,
      ]);
    } finally {
      await db.end();
    }
    await page.goto("/publisher/releases/" + id + "/edit");
    await page
      .getByLabel("Summary", { exact: true })
      .fill("Changes addressed.");
    await saved(page);
    await step(page, 6);
    for (const c of await page
      .getByRole("group", {
        name: "Required declarations",
      })
      .getByRole("checkbox")
      .all())
      await c.check();
    await page.getByRole("button", { name: "Resubmit", exact: true }).click();
    await expect(page.getByRole("status")).toContainText(
      "Server confirmed Resubmitted",
    );
  } finally {
    await other.close();
  }
});
test("Autosave outage, preserved local text, stale revision conflict, unsaved warning and pending submit guard", async ({
  page,
  browser,
  baseURL,
}) => {
  test.setTimeout(180000);
  await setup(page, false);
  const id = await create(page);
  await page.getByLabel("Headline", { exact: true }).fill("Pending release");
  await saved(page);
  const other = await browser.newContext({
      baseURL,
      storageState: await page.context().storageState(),
    }),
    second = await other.newPage();
  try {
    console.info("Contributor edits existing draft");
    await second.goto("/publisher/releases/" + id + "/edit");
    // Finish the ID-to-slug redirect and load the old revision before the
    // first tab writes. Otherwise the second tab can load the new revision.
    await expect(second).toHaveURL(page.url());
    await expect(second.getByLabel("Headline", { exact: true })).toHaveValue("Pending release");
    await expect(second.getByLabel("Summary", { exact: true })).toHaveValue("");
    await page
      .getByLabel("Summary", { exact: true })
      .fill("Owner latest summary");
    await saved(page);
    await second
      .getByLabel("Summary", { exact: true })
      .fill("Stale local summary");
    await second
      .getByRole("button", { name: "Save draft", exact: true })
      .click();
    await expect(second.getByRole("main").getByRole("alert")).toContainText(
      "Conflict",
    );
    await expect(second.getByLabel("Summary", { exact: true })).toHaveValue(
      "Stale local summary",
    );
    expect(
      (await (await page.request.get("/api/client/releases/" + id)).json())
        .summary,
    ).toBe("Owner latest summary");
    await page.route("**/api/client/releases/" + id, async (r) => {
      if (r.request().method() === "PATCH") {
        await new Promise((resolve) => setTimeout(resolve, 300));
        await r.fulfill({ status: 503, json: { message: "Test outage" } });
      } else await r.continue();
    });
    await step(page, 1);
    await page.getByLabel("Story body").fill(story);
    await expect(page.getByRole("status")).toContainText("Saving");
    await expect(page.getByRole("status")).toContainText("Save failed");
    await expect(page.getByLabel("Story body")).toHaveValue(story);
    const dialog = page.waitForEvent("dialog").then(async (warning) => {
      expect(warning.message()).toContain("unsaved");
      await warning.dismiss();
    });
    await page
      .getByRole("link", { name: "Release status and versions" })
      .click();
    await dialog;
    await expect(page).toHaveURL(/\/edit$/);
    await page.unroute("**/api/client/releases/" + id);
    await saved(page);
    await step(page, 6);
    await expect(
      page.getByText(/Only Verified organisations can submit/),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Submit for review", exact: true }),
    ).toBeDisabled();
    await page
      .getByRole("link", { name: "Open authenticated preview" })
      .click();
    await expect(
      page.getByRole("note").filter({ hasText: "Preview - not published" }),
    ).toBeVisible();
    const guest = await browser.newContext({ baseURL }),
      gp = await guest.newPage();
    try {
      for (const path of [
        "/publisher/releases",
        "/publisher/releases/new",
        "/publisher/releases/" + id,
        "/publisher/releases/" + id + "/edit",
        "/publisher/releases/" + id + "/preview",
      ]) {
        await gp.goto(path);
        await expect(gp).toHaveURL(/\/login\?/);
      }
    } finally {
      await guest.close();
    }
  } finally {
    await other.close();
  }
});

test("Preview shares the public renderer, escapes legacy hostile text and private lifecycle stays out of XML", async ({
  page,
}) => {
  test.setTimeout(120000);
  await setup(page);
  const api = new URL(process.env.PUBLIC_API_BASE_URL!);
  expect(api.hostname).toBe("127.0.0.1");
  const demo = await (
    await fetch(api.origin + "/public/releases/demo-bulletin-01")
  ).json();
  const contacts = await (
      await page.request.get("/api/client/contacts")
    ).json(),
    options = await (
      await page.request.get("/api/client/releases/options")
    ).json();
  let r = await mutation(page, "client/releases", {});
  r = await mutation(
    page,
    "client/releases/" + r.id,
    {
      revision: r.revision,
      title: "XML private release",
      summary: "Private summary",
      body: demo.body,
      industries: [options.industries[0].id],
      region: options.regions[0].id,
      contactId: contacts.items[0].id,
    },
    "PATCH",
  );
  await page.goto("/publisher/releases/" + r.id + "/preview");
  const preview = await page
    .getByRole("article")
    .locator("div")
    .last()
    .innerHTML();
  await page.goto("/press-releases/demo-bulletin-01");
  expect(
    await page
      .getByRole("article", { name: demo.title, exact: true })
      .locator("div")
      .last()
      .innerHTML(),
  ).toBe(preview);
  const { Client } = localRequire("../backend/node_modules/pg") as {
    Client: new (o: { connectionString: string }) => {
      connect(): Promise<void>;
      query(q: string, p: unknown[]): Promise<unknown>;
      end(): Promise<void>;
    };
  };
  const u = new URL(process.env.CLIENT_TEST_DATABASE_URL!);
  expect(u.hostname).toBe("127.0.0.1");
  expect(u.pathname).toMatch(/^\/test_public_/);
  const db = new Client({ connectionString: u.href });
  await db.connect();
  try {
    await db.query('UPDATE "Release" SET body=$1 WHERE id=$2', [
      "<script>window.releaseInjected=true</script>",
      r.id,
    ]);
    await page.goto("/publisher/releases/" + r.id + "/preview");
    await expect(
      page
        .getByRole("article")
        .getByText("<script>window.releaseInjected=true</script>", {
          exact: true,
        }),
    ).toBeVisible();
    expect(
      await page.evaluate(() => Object.hasOwn(window, "releaseInjected")),
    ).toBe(false);
    await expect(
      page
        .getByRole("article", { name: r.title, exact: true })
        .locator("script"),
    ).toHaveCount(0);
    await db.query('UPDATE "Release" SET body=$1 WHERE id=$2', [story, r.id]);
    async function hidden() {
      for (const path of ["/feed.xml", "/sitemap.xml"]) {
        const xml = await page.request.get(path);
        expect(xml.ok()).toBe(true);
        expect(await xml.text()).not.toContain(r.slug);
      }
      expect(
        (await page.request.get("/press-releases/" + r.slug)).status(),
      ).toBe(404);
    }
    await hidden();
    r = await mutation(page, "client/releases/" + r.id + "/submit", {
      revision: r.revision,
      declarations: [true, true, true, true],
    });
    await hidden();
    r = await mutation(page, "client/releases/" + r.id + "/recall", {
      revision: r.revision,
    });
    await hidden();
    await db.query('UPDATE "Release" SET status=$1 WHERE id=$2', [
      "Changes Requested",
      r.id,
    ]);
    await hidden();
  } finally {
    await db.end();
  }
});

test.afterEach(async ({ page }, info) => {
  if (info.status !== info.expectedStatus) {
    const r = await page.request.get("/api/me");
    console.info(
      "Failed journey session probe",
      r.status(),
      (await r.json().catch(() => ({}))).code,
    );
  }
});
