import { test, expect, type Page } from "@playwright/test";
import { randomBytes, randomUUID } from "node:crypto";
import { createRequire } from "node:module";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { actor, database, mutate } from "./media-support";

const localRequire = createRequire(join(process.cwd(), "package.json"));
const { URI } = localRequire("../backend/node_modules/otpauth") as {
  URI: { parse(uri: string): { generate(): string } };
};
test.use({ actionTimeout: 15000 });

function mail(email: string, purpose: string) {
  const directory = process.env.READER_TEST_OUTBOX!;
  const message = readdirSync(directory)
    .map((name) => JSON.parse(readFileSync(join(directory, name), "utf8")))
    .find((item) => item.to === email && item.purpose === purpose);
  expect(message, "Expected a message in the disposable local outbox").toBeDefined();
  return message;
}

async function login(page: Page, email: string, password: string) {
  await page.goto("/login");
  await page.getByLabel("Email", { exact: true }).fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Log in", exact: true }).click();
}

async function admin(page: Page, origin: string) {
  const account = await actor(page, origin);
  await database(async (db) => {
    await db.query(
      'INSERT INTO staff_assignment("userId",role) SELECT id,\'administrator\' FROM auth_user WHERE email=$1',
      [account.email],
    );
  });
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/staff\/mfa/);
  await page.getByRole("button", { name: "Set up authenticator" }).click();
  const uri = await page.getByLabel("Authenticator setup URI").inputValue();
  await page.getByLabel("Verification code").fill(URI.parse(uri).generate());
  await page.getByRole("button", { name: "Confirm enrolment" }).click();
  const backup = await page.locator(".notice code").first().innerText();
  await page.getByLabel("Use a backup code").check();
  await page.getByLabel("Verification code").fill(backup);
  await page.getByRole("button", { name: "Verify MFA", exact: true }).click();
  await expect(page).toHaveURL("/admin");
  return account;
}

test.beforeEach(async ({ context, baseURL }) => {
  const origin = new URL(baseURL!).origin;
  await context.route("**/*", (route) =>
    new URL(route.request().url()).origin === origin
      ? route.continue()
      : route.abort(),
  );
});

test("Registration, invalid login, password reset, logout and confirmed account deletion", async ({ page }) => {
  test.setTimeout(120000);
  const email = randomUUID() + "@example.invalid";
  const password = randomBytes(24).toString("base64url");
  const replacement = randomBytes(24).toString("base64url");
  await page.goto("/register");
  await page.getByLabel("Display name").fill("Account lifecycle reader");
  await page.getByLabel("Email", { exact: true }).fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await expect(page.getByRole("checkbox")).not.toBeChecked();
  await page.getByRole("button", { name: "Register", exact: true }).click();
  await expect(page.getByRole("main").getByRole("status")).toContainText("verification link");
  await login(page, email, password);
  await expect(page.getByRole("main").getByRole("status")).toContainText("Unable to sign in");
  await page.goto("/verify-email" + new URL(mail(email, "verify_email").url).hash);
  await page.getByRole("button", { name: "Verify email", exact: true }).click();
  await expect(page.getByRole("main").getByRole("status")).toContainText("Email verified");
  await login(page, email, "incorrect-password");
  await expect(page.getByRole("main").getByRole("status")).toContainText("Unable to sign in");
  await login(page, email, password);
  await expect(page).toHaveURL("/reader");
  const menu = page.getByRole("button", { name: "Open menu", exact: true });
  if (await menu.isVisible()) await menu.click();
  await page.getByRole("button", { name: "Log out", exact: true }).click();
  await expect(page).toHaveURL("/");
  expect((await page.request.get("/api/me")).status()).toBe(401);
  await page.goto("/reader/profile");
  await expect(page).toHaveURL(/\/login\?/);
  await page.goto("/forgot-password");
  await page.getByLabel("Email", { exact: true }).fill(email);
  await page.getByRole("button", { name: "Request reset" }).click();
  await expect(page.getByRole("main").getByRole("status")).toContainText("reset link");
  await page.goto("/reset-password" + new URL(mail(email, "reset_password").url).hash);
  await page.getByLabel("Password", { exact: true }).fill(replacement);
  await page.getByRole("button", { name: "Reset password", exact: true }).click();
  await expect(page.getByRole("main").getByRole("status")).toContainText("Password reset");
  await login(page, email, password);
  await expect(page.getByRole("main").getByRole("status")).toContainText("Unable to sign in");
  await login(page, email, replacement);
  await expect(page).toHaveURL("/reader");
  await page.goto("/reader/profile");
  await page.getByLabel("Display name").fill("Updated lifecycle reader");
  await page.getByRole("button", { name: "Save profile" }).click();
  await expect(page.getByRole("main").getByRole("status")).toContainText("Changes saved");
  await page.reload();
  await expect(page.getByLabel("Display name")).toHaveValue("Updated lifecycle reader");
  await page.getByLabel("Confirm password", { exact: true }).fill(replacement);
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: "Download my JSON" }).click(),
  ]);
  const exported = JSON.parse(readFileSync((await download.path())!, "utf8"));
  expect(JSON.stringify(exported)).toContain(email);
  expect(JSON.stringify(exported)).not.toMatch(/passwordHash|encryptedSecret/);
  await page.getByLabel("Password for deletion").fill(replacement);
  await page.getByLabel("Type DELETE MY ACCOUNT").fill("DELETE MY ACCOUNT");
  await page.getByRole("button", { name: "Delete my account", exact: true }).click();
  await expect(page).toHaveURL("/");
  expect((await page.request.get("/api/me")).status()).toBe(401);
  await login(page, email, replacement);
  await expect(page.getByRole("main").getByRole("status")).toContainText("Unable to sign in");
});

test("Publisher adds, edits and removes contacts, deletes a draft and revokes an invitation", async ({ page, baseURL }) => {
  test.setTimeout(120000);
  const account = await actor(page, new URL(baseURL!).origin);
  await mutate(page, account.headers, "client/start", { name: "CRUD fixture organisation", acceptTerms: true });
  await page.goto("/client/contacts");
  await page.getByLabel("Contact name", { exact: true }).fill("Original contact");
  await page.getByLabel("Contact role", { exact: true }).fill("Press office");
  await page.getByLabel("Contact email", { exact: true }).fill("press@example.invalid");
  await page.getByRole("button", { name: "Add contact", exact: true }).click();
  const contact = page.getByRole("main").getByRole("listitem").filter({ hasText: "press@example.invalid" });
  await expect(contact).toContainText("Original contact");
  await contact.getByRole("button", { name: "Edit contact" }).click();
  await page.getByLabel("Contact name", { exact: true }).fill("Updated contact");
  await page.getByRole("button", { name: "Save contact", exact: true }).click();
  await expect(contact).toContainText("Updated contact");
  await page.reload();
  await expect(contact).toContainText("Updated contact");
  await contact.getByRole("button", { name: "Remove contact" }).click();
  await expect(page.getByText("No contacts yet.", { exact: true })).toBeVisible();
  await page.goto("/client/releases/new");
  await page.getByRole("button", { name: "Create draft", exact: true }).click();
  await expect(page).toHaveURL(/\/client\/releases\/[^/]+\/edit$/);
  const id = new URL(page.url()).pathname.split("/")[3];
  await page.goto("/client/releases/" + id);
  page.once("dialog", (dialog) => void dialog.dismiss());
  await page.getByRole("button", { name: "Delete draft", exact: true }).click();
  expect((await page.request.get("/api/client/releases/" + id)).status()).toBe(200);
  page.once("dialog", (dialog) => void dialog.accept());
  await page.getByRole("button", { name: "Delete draft", exact: true }).click();
  await expect(page).toHaveURL("/client/releases");
  expect((await page.request.get("/api/client/releases/" + id)).status()).toBe(404);
  await page.goto("/client/team");
  const invited = randomUUID() + "@example.invalid";
  await page.getByLabel("Contributor email").fill(invited);
  await page.getByRole("button", { name: "Invite Contributor", exact: true }).click();
  const invitation = page.getByRole("listitem").filter({ hasText: invited });
  await expect(invitation).toBeVisible();
  await invitation.getByRole("button", { name: "Revoke invitation" }).click();
  await expect(invitation).toHaveCount(0);
  await page.reload();
  await expect(page.getByText("No pending invitations.", { exact: true })).toBeVisible();
});

test("Administrator creates and edits taxonomy, publishes guidance and suspends and restores a reader", async ({ page, browser, baseURL }) => {
  test.setTimeout(150000);
  const origin = new URL(baseURL!).origin;
  const other = await browser.newContext({ baseURL });
  try {
    const readerPage = await other.newPage();
    const reader = await actor(readerPage, origin);
    await admin(page, origin);
    await page.goto("/admin/taxonomy");
    const slug = "qa-category-" + randomUUID().slice(0, 8);
    await page.getByLabel("Category name", { exact: true }).fill("QA category");
    await page.getByLabel("Permanent slug").fill(slug);
    await page.getByRole("button", { name: "Add category", exact: true }).click();
    await expect(page.getByRole("status")).toContainText("server confirmed");
    const category = page.getByLabel("Name for " + slug, { exact: true });
    await page.locator("details").filter({ has: category }).locator("summary").click();
    await category.fill("QA category updated");
    await page.locator("form").filter({ has: category }).getByRole("button", { name: "Save category", exact: true }).click();
    await expect(page.getByRole("status")).toContainText("server confirmed");
    await page.reload();
    await expect(category).toHaveValue("QA category updated");
    await page.goto("/admin/guidelines");
    const guidance = "Check facts, attribution, image rights and organisation authority before publication.";
    await page.getByLabel("Public editorial guidance").fill(guidance);
    await page.getByRole("button", { name: "Save guidelines", exact: true }).click();
    await expect(page.getByRole("status")).toContainText("server confirmed");
    await page.goto("/editorial-guidelines");
    await expect(page.getByText(guidance, { exact: true })).toBeVisible();
    await page.goto("/admin/readers");
    await page.getByLabel("Exact account email").fill(reader.email);
    await page.getByLabel("Operational reason", { exact: true }).fill("Disposable QA account access check");
    await page.getByRole("button", { name: "Look up account", exact: true }).click();
    await expect(page.getByRole("status")).toContainText("Account found");
    await page.getByLabel("Account action reason").fill("Disposable QA account suspension check");
    await page.getByRole("button", { name: "Suspend account", exact: true }).click();
    await expect(page.getByRole("button", { name: "Restore account", exact: true })).toBeVisible();
    expect((await readerPage.request.get("/api/me")).status()).toBe(401);
    await page.getByRole("button", { name: "Restore account", exact: true }).click();
    await expect(page.getByRole("button", { name: "Suspend account", exact: true })).toBeVisible();
    const [download] = await Promise.all([
      page.waitForEvent("download"),
      page.getByRole("button", { name: "Export account details", exact: true }).click(),
    ]);
    expect(download.suggestedFilename()).toBe("operational-account.json");
    const exported = readFileSync((await download.path())!, "utf8");
    expect(exported).toContain(reader.email);
    expect(exported).not.toMatch(/passwordHash|encryptedSecret|bookmark/);
  } finally {
    await other.close();
  }
});

test("Administrator verifies and moderates an organisation and manages invited staff access", async ({ page, browser, baseURL }) => {
  test.setTimeout(150000);
  const origin = new URL(baseURL!).origin;
  const other = await browser.newContext({ baseURL });
  try {
    const client = await other.newPage();
    const publisher = await actor(client, origin);
    const name = "Admin QA organisation " + randomUUID().slice(0, 8);
    await mutate(client, publisher.headers, "client/start", { name, acceptTerms: true });
    await mutate(client, publisher.headers, "client/verification", { statement: "Authorised disposable QA organisation owner", website: null });
    await admin(page, origin);
    await page.goto("/admin/organisations");
    const organisation = page.locator("article").filter({ has: page.getByRole("heading", { name, exact: true }) });
    await organisation.getByLabel("Verification decision").selectOption("Verified");
    await organisation.getByLabel("Evidence and decision reason").fill("Verified authority in the disposable QA fixture");
    await organisation.getByRole("button", { name: "Record verification decision" }).click();
    await expect(organisation.locator(".status-chip")).toHaveText("verified");
    await client.goto("/client/newsroom");
    await client.getByLabel("Activate newsroom").check();
    await client.getByRole("button", { name: "Save newsroom", exact: true }).click();
    await expect(client.getByRole("main").getByRole("status")).toContainText("saved");
    const company = await (await client.request.get("/api/client/context")).json();
    expect((await client.request.get("/newsroom/" + company.slug)).status()).toBe(200);
    await organisation.getByLabel("Hide public newsroom").check();
    await organisation.getByLabel("Newsroom moderation reason").fill("Temporary moderation in the disposable QA fixture");
    await organisation.getByRole("button", { name: "Save newsroom moderation" }).click();
    await expect(organisation.getByText("Newsroom: Suspended by staff", { exact: true })).toBeVisible();
    expect((await client.request.get("/newsroom/" + company.slug)).status()).toBe(404);
    await organisation.getByLabel("Hide public newsroom").uncheck();
    await organisation.getByRole("button", { name: "Save newsroom moderation" }).click();
    await expect(page.getByRole("status")).toContainText("server confirmed");
    expect((await client.request.get("/newsroom/" + company.slug)).status()).toBe(200);

    const invited = await actor(client, origin);
    await page.goto("/admin/staff");
    await page.getByLabel("Staff email").fill(invited.email);
    await page.getByLabel("Staff role").selectOption("editor");
    await page.getByRole("button", { name: "Invite staff", exact: true }).click();
    await expect(page.getByRole("status")).toContainText("Invitation recorded");
    await client.goto("/staff-invite" + new URL(mail(invited.email, "staff_invite").url).hash);
    await client.getByRole("button", { name: "Accept staff invitation", exact: true }).click();
    await expect(client).toHaveURL(/\/login\?returnTo=/);
    expect((await client.request.get("/api/me")).status()).toBe(401);
    await page.reload();
    const staff = page.locator("article").filter({ hasText: invited.email });
    await expect(staff).toContainText("editor");
    await staff.getByLabel("New role").selectOption("support");
    page.once("dialog", (dialog) => void dialog.accept());
    await staff.getByRole("button", { name: "Update staff role" }).click();
    await expect(staff.getByLabel("New role")).toHaveValue("support");
    await expect(page.getByRole("status")).toContainText("server confirmed");
    page.once("dialog", (dialog) => void dialog.accept());
    await staff.getByRole("button", { name: "Suspend staff", exact: true }).click();
    await expect(staff.getByRole("button", { name: "Restore staff", exact: true })).toBeVisible();
    page.once("dialog", (dialog) => void dialog.accept());
    await staff.getByRole("button", { name: "Restore staff", exact: true }).click();
    await expect(staff.getByRole("button", { name: "Suspend staff", exact: true })).toBeVisible();
    page.once("dialog", (dialog) => void dialog.accept());
    await staff.getByRole("button", { name: "Send password recovery", exact: true }).click();
    await expect(page.getByRole("status")).toContainText("server confirmed");
    expect(mail(invited.email, "reset_password")).toBeDefined();
    await staff.getByLabel("New role").selectOption("");
    page.once("dialog", (dialog) => void dialog.accept());
    await staff.getByRole("button", { name: "Update staff role" }).click();
    await expect(staff).toHaveCount(0);
    await page.reload();
    await expect(staff).toHaveCount(0);
  } finally {
    await other.close();
  }
});
