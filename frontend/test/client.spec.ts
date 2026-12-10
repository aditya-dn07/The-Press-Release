import { test, expect, type Page } from "@playwright/test";
import { randomUUID, randomBytes } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { execFileSync } from "node:child_process";
import AxeBuilder from "@axe-core/playwright";
const password = randomBytes(24).toString("base64url");
function message(email: string, purpose: string) {
  return readdirSync(process.env.READER_TEST_OUTBOX!)
    .map((n) =>
      JSON.parse(
        readFileSync(join(process.env.READER_TEST_OUTBOX!, n), "utf8"),
      ),
    )
    .filter((m) => m.to === email && m.purpose === purpose)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];
}
async function account(page: Page, email: string) {
  await page.goto("/register");
  await page.getByLabel("Display name").fill("Client test Reader");
  await page.getByLabel("Email", { exact: true }).fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Register", exact: true }).click();
  await expect(page.getByRole("main").getByRole("status")).toContainText(
    "verification link",
  );
  const link = message(email, "verify_email").url;
  await page.goto("/verify-email#" + new URL(link).hash.slice(1));
  await page.getByRole("button", { name: "Verify email", exact: true }).click();
  await expect(page.getByRole("main").getByRole("status")).toContainText(
    "verified",
  );
  await page.goto("/login?returnTo=/client/start");
  await page.getByLabel("Email", { exact: true }).fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Log in", exact: true }).click();
  await expect(page).toHaveURL("/client/start");
}
async function accessible(page: Page) {
  await expect(page.getByText("Loading…", { exact: true })).toHaveCount(0);
  expect(
    (
      await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
        .analyze()
    ).violations.map(
      (v) => v.id + " " + v.nodes.map((n) => n.target.join(" ")).join(", "),
    ),
  ).toEqual([]);
  await expect(page.locator("a[href='#']")).toHaveCount(0);
}
test.beforeEach(async ({ context, baseURL }) => {
  const origin = new URL(baseURL!).origin;
  await context.route("**/*", (r) =>
    new URL(r.request().url()).origin === origin ? r.continue() : r.abort(),
  );
});
test("Publisher setup, shared CLI verification, newsroom, team, notifications and accessibility", async ({
  page,
  browser,
  baseURL,
}) => {
  test.setTimeout(240000);
  const owner = randomUUID() + "@example.invalid",
    contributor = randomUUID() + "@example.invalid";
  await page.goto("/client");
  await expect(page).toHaveURL(/\/login\?/);
  await account(page, owner);
  await page.goto("/client");
  await expect(page).toHaveURL("/client/start");
  await accessible(page);
  await page
    .getByLabel("Display name", { exact: true })
    .fill("Local <script>client</script> " + randomUUID().slice(0, 8));
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Create organisation" }).click();
  await expect(page).toHaveURL("/client");
  await expect(page.getByText("Verification · Unverified")).toBeVisible();
  await page.goto("/client/organisation/verification");
  await page
    .getByLabel("Authority statement")
    .fill("I own this company. Confirm via its website and contact library.");
  await page.getByRole("button", { name: "Request verification" }).click();
  await expect(page.getByText("Verification · Pending")).toBeVisible();
  const context = await (await page.request.get("/api/client/context")).json();
  // An activated Pending newsroom is still private. Leave it inactive for the original Verified activation checks.
  await page.goto("/client/newsroom");
  await page.getByLabel("Activate newsroom").check();
  await page.getByRole("button", { name: "Save newsroom" }).click();
  await expect(page.getByRole("main").getByRole("status")).toContainText("saved");
  expect((await page.request.get("/newsroom/" + context.slug)).status()).toBe(404);
  await page.getByLabel("Activate newsroom").uncheck();
  await page.getByRole("button", { name: "Save newsroom" }).click();
  await expect(page.getByRole("main").getByRole("status")).toContainText("saved");
  execFileSync(
    process.execPath,
    [
      "dist/client/dev-decide.js",
      context.slug,
      "--decision",
      "verified",
      "--note",
      "Browser harness authority check",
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
        FRONTEND_URL: baseURL,
        COOKIE_SECURE: "false",
        MAIL_TRANSPORT: "local-outbox",
        AUTH_SECRET: randomBytes(48).toString("base64url"),
        MFA_ENCRYPTION_KEY: randomBytes(32).toString("base64url"),
        TEST_OUTBOX_DIRECTORY: process.env.READER_TEST_OUTBOX,
      },
    },
  );
  expect((await page.request.get("/newsroom/" + context.slug)).status()).toBe(
    404,
  );
  await page.goto("/client/newsroom");
  await page
    .getByLabel("Description", { exact: true })
    .fill("<script>window.clientInjected=true</script>");
  await page.getByLabel("Activate newsroom").check();
  await page.getByRole("button", { name: "Save newsroom" }).click();
  await expect(page.getByRole("main").getByRole("status")).toContainText(
    "saved",
  );
  await page.goto("/newsroom/" + context.slug);
  await expect(
    page.getByText("<script>window.clientInjected=true</script>", {
      exact: true,
    }),
  ).toBeVisible();
  expect(
    await page.evaluate(() => Object.hasOwn(window, "clientInjected")),
  ).toBe(false);
  await page.goto("/client/team");
  await page.getByLabel("Contributor email").fill(contributor);
  await page
    .getByRole("button", { name: "Invite Contributor", exact: true })
    .click();
  await expect(page.getByRole("main")).toContainText(contributor);
  const invite = message(contributor, "contributor_invite").url;
  const other = await browser.newContext({ baseURL }),
    second = await other.newPage();
  try {
    await account(second, contributor);
    await second.goto(new URL(invite).pathname + new URL(invite).hash);
    await second
      .getByRole("button", { name: "Accept Contributor invitation" })
      .click();
    await expect(second).toHaveURL("/client");
    const nav = second.getByRole("navigation", { name: "Client navigation" });
    await expect(
      nav.getByRole("link", { name: "Contacts", exact: true }),
    ).toBeVisible();
    await expect(
      nav.getByRole("link", { name: "Team", exact: true }),
    ).toHaveCount(0);
    for (const route of [
      "/client/team",
      "/client/newsroom",
      "/client/organisation",
      "/client/organisation/verification",
    ]) {
      await second.goto(route);
      await expect(second).toHaveURL("/client");
    }
    await second.goto("/client/contacts");
    await second.getByLabel("Contact name").fill("Press contact");
    await second.getByLabel("Contact role").fill("Communications");
    await second.getByLabel("Contact email").fill("press@example.invalid");
    await second.getByRole("button", { name: "Add contact" }).click();
    await expect(second.getByRole("main")).toContainText("Press contact");
  } finally {
    await other.close();
  }
  await page.goto("/client/notifications");
  await expect(page.getByRole("main")).toContainText("Contributor joined");
  await page.getByRole("button", { name: "Mark all read" }).click();
  await expect(page.getByText("0 unread notifications")).toBeVisible();
  for (const route of [
    "/client",
    "/client/organisation",
    "/client/organisation/verification",
    "/client/team",
    "/client/contacts",
    "/client/newsroom",
    "/client/notifications",
  ]) {
    await page.goto(route);
    await accessible(page);
  }
});
