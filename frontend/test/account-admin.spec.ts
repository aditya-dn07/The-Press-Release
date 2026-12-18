import { test, expect, type Page } from "@playwright/test";
import { randomBytes, randomUUID } from "node:crypto";
import { createRequire } from "node:module";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { actor, database, mutate } from "./media-support";

const localRequire = createRequire(join(process.cwd(), "package.json"));
const { URI } = localRequire("../backend/node_modules/otpauth") as {
  URI: { parse(uri: string): { generate(): string } };
};
test.use({ actionTimeout: 15000 });

async function renderedFontFamilies(page: Page, selector: string, expectedFamily: string) {
  await page.evaluate(async()=>{await document.fonts.ready;});
  const session = await page.context().newCDPSession(page);
  try {
    await session.send('DOM.enable');
    await session.send('CSS.enable');
    const {root} = await session.send('DOM.getDocument', {depth: 0});
    const {nodeId} = await session.send('DOM.querySelector', {nodeId: root.nodeId, selector});
    expect(nodeId, 'Font sample exists: '+selector).toBeGreaterThan(0);
    const {fonts} = await session.send('CSS.getPlatformFontsForNode', {nodeId});
    const families = [...new Set<string>(fonts.filter((font: {glyphCount: number})=>font.glyphCount>0).map((font: {familyName: string})=>font.familyName))].sort();
    expect(families.length, 'Browser rendered a font for '+selector).toBeGreaterThan(0);
    expect(families.some(family=>family.toLowerCase().includes(expectedFamily.toLowerCase())), expectedFamily+' is actually rendered, not a fallback').toBe(true);
    return families;
  } finally {
    await session.detach();
  }
}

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
  const spare = await page.locator('.notice code').nth(1).innerText();
  const backup = await page.locator(".notice code").first().innerText();
  await page.getByLabel("Use a backup code").check();
  await page.getByLabel("Verification code").fill(backup);
  await page.getByRole("button", { name: "Verify MFA", exact: true }).click();
  await expect(page).toHaveURL("/admin");
  return {...account,spare};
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
  // The URL can change before the new document and navigation have hydrated.
  await expect(page.getByRole("main").getByText(/\d+ saved · \d+ followed/)).toBeVisible();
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
  await page.goto("/publisher/contacts");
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
  await page.goto("/publisher/releases/new");
  await page.getByRole("button", { name: "Create draft", exact: true }).click();
  await expect(page).toHaveURL(/\/publisher\/releases\/[^/]+\/edit$/);
  const id = new URL(page.url()).pathname.split("/")[3];
  await page.goto("/publisher/releases/" + id);
  page.once("dialog", (dialog) => void dialog.dismiss());
  await page.getByRole("button", { name: "Delete draft", exact: true }).click();
  expect((await page.request.get("/api/client/releases/" + id)).status()).toBe(200);
  page.once("dialog", (dialog) => void dialog.accept());
  await page.getByRole("button", { name: "Delete draft", exact: true }).click();
  await expect(page).toHaveURL("/publisher/releases");
  expect((await page.request.get("/api/client/releases/" + id)).status()).toBe(404);
  await page.goto("/publisher/team");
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
    const description=page.getByRole("textbox",{name:"Description",exact:true});
    await description.fill("Regional sector updates");
    await description.press("Control+a");
    await description.press("Control+b");
    await expect(description.locator("strong")).toHaveText("Regional sector updates");
    await page.getByRole("button", { name: "Add category", exact: true }).click();
    await expect(page.getByRole("status")).toContainText("server confirmed");
    const category = page.getByLabel("Name for " + slug, { exact: true });
    await page.locator("details").filter({ has: category }).locator("summary").click();
    await category.fill("QA category updated");
    await page.locator("form").filter({ has: category }).getByRole("button", { name: "Save category", exact: true }).click();
    await expect(page.getByRole("status")).toContainText("server confirmed");
    await page.reload();
    await expect(category).toHaveValue("QA category updated");
    const terms=await (await page.request.get("/api/admin/taxonomy")).json();
    expect(terms.industry.find((item:{slug:string})=>item.slug===slug)).toMatchObject({description:"Regional sector updates",descriptionRich:{contentFormat:1}});
    await page.locator('details').filter({has:category}).locator('summary').click();
    await page.getByRole('button',{name:'Delete category QA category updated',exact:true}).click();
    await page.getByRole('dialog').getByRole('button',{name:'Cancel'}).click();
    await expect(category).toHaveCount(1);
    await page.getByRole('button',{name:'Delete category QA category updated',exact:true}).click();
    const confirm=page.getByRole('dialog').getByRole('button',{name:'Confirm',exact:true});
    await expect(confirm).toBeDisabled();
    await page.getByRole('dialog').getByRole('textbox').fill(slug);
    await confirm.click();
    await expect(category).toHaveCount(0);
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

test("Administrator forms validate input, preserve failed edits and recover from expired MFA", async ({ page, baseURL }) => {
  test.setTimeout(180000);
  await admin(page, new URL(baseURL!).origin);
  await page.goto('/admin/taxonomy');
  const form=page.locator('form').filter({has:page.getByLabel('Category name',{exact:true})});
  let writes=0;
  page.on('request',request=>{if(request.method()==='POST'&&request.url().endsWith('/api/admin/taxonomy'))writes++;});
  await page.getByLabel('Category name',{exact:true}).fill('Validation category');
  await page.getByLabel('Permanent slug').fill('Invalid Slug');
  await page.getByRole('button',{name:'Add category',exact:true}).click();
  expect(await form.evaluate(node=>(node as HTMLFormElement).checkValidity())).toBe(false);
  expect(writes).toBe(0);
  await page.getByLabel('Permanent slug').fill('qa-city-'+randomUUID().slice(0,8));
  await page.getByLabel('Category type').selectOption('city');
  await expect(page.getByLabel('Region for a new city')).toBeEnabled();
  await page.getByRole('button',{name:'Add category',exact:true}).click();
  expect(await form.evaluate(node=>(node as HTMLFormElement).checkValidity())).toBe(false);
  expect(writes).toBe(0);
  const categories=await (await page.request.get('/api/admin/taxonomy')).json();
  await page.getByLabel('Region for a new city').selectOption(categories.region[0].id);
  await page.getByRole('button',{name:'Add category',exact:true}).click();
  await expect(page.getByRole('status')).toContainText('server confirmed');
  expect(writes).toBe(1);
  const draftSlug='qa-retained-'+randomUUID().slice(0,8);
  await page.getByLabel('Category type').selectOption('topic');
  await expect(page.getByLabel('Region for a new city')).toHaveCount(0);
  await page.getByLabel('Category name',{exact:true}).fill('Retained form input');
  await page.getByLabel('Permanent slug').fill(draftSlug);
  await page.route('**/api/admin/taxonomy',route=>route.request().method()==='POST'?route.fulfill({status:403,contentType:'application/json',body:JSON.stringify({code:'step_up_required'})}):route.continue());
  await page.getByRole('button',{name:'Add category',exact:true}).click();
  await expect(page.getByRole('main').getByRole('alert')).toContainText('Verification required');
  await expect(page.getByLabel('Category name',{exact:true})).toHaveValue('Retained form input');
  await expect(page.getByLabel('Permanent slug')).toHaveValue(draftSlug);
  await expect(page.getByText('Loading panel…',{exact:true})).toHaveCount(0);
  await expect(page.getByRole('link',{name:'Verify MFA again',exact:true})).toHaveAttribute('href','/admin/security?returnTo=%2Fadmin%2Ftaxonomy');
  await page.unroute('**/api/admin/taxonomy');
  await page.getByRole('button',{name:'Add category',exact:true}).click();
  await expect(page.getByRole('main').getByRole('alert')).toHaveCount(0);
  await expect(page.getByRole('status')).toContainText('server confirmed');
  await page.route('**/api/admin/taxonomy',route=>route.fulfill({status:403,contentType:'application/json',body:JSON.stringify({code:'step_up_required'})}));
  await page.reload();
  await expect(page.getByRole('main').getByRole('alert')).toContainText('Verification required');
  await expect(page.getByText('Loading panel…',{exact:true})).toHaveCount(0);
  await page.getByRole('link',{name:'Verify MFA again',exact:true}).click();
  await expect(page).toHaveURL(/\/admin\/security\?returnTo=/);
  await expect(page.getByLabel('Verification code')).toBeVisible();
  await page.unroute('**/api/admin/taxonomy');
});

test("Administrator dashboard uses real counts, functional shortcuts and responsive navigation", async ({ page, baseURL }, info) => {
  test.setTimeout(120000);
  await admin(page, new URL(baseURL!).origin);
  await expect(page.getByRole("heading", { level: 1, name: "Dashboard", exact: true })).toBeVisible();
  const publicPage = await page.context().newPage();
  await publicPage.goto("/");
  const publicRendered = {heading: await renderedFontFamilies(publicPage,'h1','Georgia'), body: await renderedFontFamilies(publicPage,'#home-title + p','Public Sans')};
  const publicFonts = await publicPage.evaluate(() => ({ body: getComputedStyle(document.body).fontFamily, heading: getComputedStyle(document.querySelector("h1")!).fontFamily, headingWeight: getComputedStyle(document.querySelector("h1")!).fontWeight }));
  await publicPage.close();
  const adminFonts = await page.evaluate(() => ({ body: getComputedStyle(document.querySelector(".admin-shell")!).fontFamily, heading: getComputedStyle(document.querySelector("h1")!).fontFamily, headingWeight: getComputedStyle(document.querySelector("h1")!).fontWeight }));
  expect(adminFonts).toEqual(publicFonts);
  const adminRendered = {heading: await renderedFontFamilies(page,'h1','Georgia'), body: await renderedFontFamilies(page,'.admin-page-heading p','Public Sans')};
  expect(adminRendered).toEqual(publicRendered);
  console.info('Homepage/admin rendered font match: '+JSON.stringify(publicRendered)+'; heading weight '+publicFonts.headingWeight);
  const data = await (await page.request.get("/api/admin/dashboard")).json();
  const overview = page.getByRole("region", { name: "Publishing overview" });
  await expect(overview.locator(".admin-donut strong")).toHaveText(String(data.total));
  await expect(overview.locator(".admin-stat-card").filter({ hasText: "Awaiting review" }).locator(":scope > strong")).toHaveText(String((data.counts.Submitted ?? 0) + (data.counts.Resubmitted ?? 0)));
  await expect(overview.locator(".admin-stat-card").filter({ hasText: "Published" }).locator(":scope > strong")).toHaveText(String(data.counts.Published ?? 0));
  const menu = page.getByRole("button", { name: "Open menu", exact: true });
  if (await menu.isVisible()) {
    await expect(page.getByRole("navigation", { name: "Staff navigation" })).toBeHidden();
    await menu.click();
    await expect(page.getByRole("navigation", { name: "Staff navigation" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Close sidebar", exact: true })).toBeFocused();
    await page.keyboard.press("Shift+Tab");
    await expect(page.locator(".admin-sidebar-bottom").getByRole("link", { name: "View website", exact: true })).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(page.getByRole("button", { name: "Close sidebar", exact: true })).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("navigation", { name: "Staff navigation" })).toBeHidden();
    await expect(menu).toBeFocused();
    await menu.click();
    await page.getByRole("button", { name: "Close sidebar", exact: true }).click();
    await expect(menu).toBeFocused();
    await menu.click();
    await page.getByRole("button", { name: "Close navigation", exact: true }).click();
    await expect(page.getByRole("navigation", { name: "Staff navigation" })).toBeHidden();
  } else {
    await page.getByRole("button", { name: "Collapse sidebar", exact: true }).click();
    await expect(page.getByRole("button", { name: "Expand sidebar", exact: true })).toHaveAttribute("aria-expanded", "false");
    await page.getByRole("button", { name: "Expand sidebar", exact: true }).click();
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: join(tmpdir(), "tpr-admin-dashboard-" + info.project.name + "-20261216.png"), fullPage: true });
  await overview.locator(".admin-stat-card").filter({ hasText: "Published" }).click();
  await expect(page).toHaveURL(/\/admin\/review\?status=Published$/);
  await expect(page.getByRole("combobox", { name: "Review status", exact: true })).toHaveValue("Published");
  await expect(page.getByText(String(data.counts.Published ?? 0) + " submissions", { exact: true })).toBeVisible();
  const search = page.getByRole("searchbox", { name: "Search workspace", exact: true });
  if (await search.isVisible()) {
    await search.fill("Private fixture Submitted");
    await page.getByRole("button", { name: "Search workspace", exact: true }).click();
    await expect(page.getByRole("link", { name: "Private fixture Submitted", exact: true })).toBeVisible();
    await expect(page.getByRole("searchbox", { name: "Search submissions", exact: true })).toHaveValue("Private fixture Submitted");
  }
});

test("Administrator offers only active administrators and editors as reviewers", async ({ page, baseURL }) => {
  test.setTimeout(120000);
  await admin(page, new URL(baseURL!).origin);
  await database(async db => {
    for (const [name, role, status] of [
      ["QA Eligible Editor", "editor", "active"],
      ["QA Suspended Editor", "editor", "suspended"],
      ["QA Finance Reviewer", "finance", "active"],
      ["QA Support Reviewer", "support", "active"],
    ]) {
      const id = randomUUID();
      await db.query('INSERT INTO auth_user(id,email,name,status,"emailVerifiedAt") VALUES($1,$2,$3,$4,now())', [id, id + "@example.invalid", name, status]);
      await db.query('INSERT INTO staff_assignment("userId",role) VALUES($1,$2)', [id, role]);
    }
  });
  const queue = await (await page.request.get("/api/admin/releases?status=Submitted")).json();
  await page.goto("/admin/releases/" + queue.items[0].id);
  const reviewers = page.getByRole("combobox", { name: "Assigned reviewer", exact: true });
  await expect(reviewers.getByRole("option", { name: "QA Eligible Editor", exact: true })).toHaveCount(1);
  for (const name of ["QA Suspended Editor", "QA Finance Reviewer", "QA Support Reviewer"]) {
    await expect(reviewers.getByRole("option", { name, exact: true })).toHaveCount(0);
  }
  await reviewers.selectOption({ label: "QA Eligible Editor" });
  await page.getByRole("button", { name: "Start review", exact: true }).click();
  await expect(page.getByText("Reviewer: QA Eligible Editor", { exact: true })).toBeVisible();
  await expect(page.getByRole("combobox", { name: "Review outcome", exact: true })).toBeVisible();
});

test("Administrator can repeat unchanged queue filters and recover from empty results", async ({ page, baseURL }) => {
  test.setTimeout(120000);
  await admin(page, new URL(baseURL!).origin);
  const filter = page.getByRole("button", { name: "Filter queue", exact: true });
  const refresh = () => Promise.all([
    page.waitForResponse(response => response.request().method() === "GET" && new URL(response.url()).pathname === "/api/admin/releases"),
    filter.click(),
  ]);
  await expect(page.getByRole("table")).toBeVisible();
  for (let repeat = 0; repeat < 2; repeat++) {
    await refresh();
    await expect(page.getByText("Loading queue…", { exact: true })).toHaveCount(0);
    await expect(page.getByRole("table")).toBeVisible();
  }
  await page.getByLabel("Search submissions").fill("no-matching-release-" + randomUUID());
  for (let repeat = 0; repeat < 2; repeat++) {
    await refresh();
    await expect(page.getByText("No submissions match these filters.", { exact: true })).toBeVisible();
  }
  await page.getByLabel("Search submissions").fill("");
  await page.getByRole("combobox", { name: "Review status", exact: true }).selectOption("Published");
  await refresh();
  await expect(page.getByRole("table")).toBeVisible();
  await refresh();
  await expect(page.getByText("Loading queue…", { exact: true })).toHaveCount(0);
  await expect(page.getByRole("table")).toBeVisible();
});

test("Administrator featured selection matches saved state after refresh and reload", async ({ page, baseURL }) => {
  test.setTimeout(120000);
  await admin(page, new URL(baseURL!).origin);
  const queue = await (await page.request.get("/api/admin/releases?status=Published")).json();
  const release = queue.items[0];
  const path = "/admin/releases/" + release.id;
  const original = await (await page.request.get("/api" + path)).json();
  expect(typeof original.featured).toBe("boolean");
  await page.goto(path);
  const selected = page.getByRole("checkbox", { name: "Include in featured releases", exact: true });
  await expect(selected).toBeChecked({ checked: original.featured });
  for (const featured of [!original.featured, original.featured]) {
    await selected.setChecked(featured);
    await page.getByRole("textbox", { name: "Curation reason", exact: true }).fill("Disposable browser regression for saved featured selection");
    await page.getByRole("button", { name: "Save featured selection", exact: true }).click();
    await expect(page.getByText("Featured selection saved.", { exact: true })).toBeVisible();
    await expect.poll(async () => (await (await page.request.get("/api" + path)).json()).featured).toBe(featured);
    await page.getByRole("button", { name: "Reload current status", exact: true }).click();
    await expect(selected).toBeChecked({ checked: featured });
    await page.reload();
    await expect(selected).toBeChecked({ checked: featured });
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
    const operator=await admin(page, origin);
    await page.goto("/admin/organisations");
    const organisation = page.locator("article").filter({ has: page.getByRole("heading", { name, exact: true }) });
    await organisation.getByText('Manage verification and newsroom',{exact:true}).click();
    await organisation.getByLabel("Verification decision").selectOption("Verified");
    await organisation.getByLabel("Evidence and decision reason").fill("Verified authority in the disposable QA fixture");
    await organisation.getByRole("button", { name: "Record verification decision" }).click();
    await expect(organisation.locator(".status-chip")).toHaveText("verified");
    await client.goto("/publisher/newsroom");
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

    await organisation.getByText('Members and releases').click();
    await expect(page.getByText('No releases yet.')).toBeVisible();
    const invited = await actor(client, origin);
    await page.goto("/admin/staff");
    await page.getByLabel("Staff email").fill(invited.email);
    await database(async db=>{
      await db.query(`UPDATE staff_assignment SET granted_at=now()-interval '15 minutes' WHERE "userId"=(SELECT id FROM auth_user WHERE email=$1)`,[operator.email]);
      await db.query(`UPDATE auth_session SET "createdAt"=now()-interval '13 minutes', mfa_verified_at=now()-interval '12 minutes' WHERE "userId"=(SELECT id FROM auth_user WHERE email=$1)`,[operator.email]);
    });
    await page.getByLabel("Staff role").selectOption("editor");
    await page.getByRole("button", { name: "Invite staff", exact: true }).click();
    await page.getByLabel("Use a backup code").check();
    await page.getByLabel("Verification code").fill(operator.spare);
    await page.getByRole("button",{name:"Verify and continue"}).click();
    await expect(page.getByRole("status")).toContainText("Invitation recorded");
    await client.goto("/staff-invite" + new URL(mail(invited.email, "staff_invite").url).hash);
    await client.getByRole("button", { name: "Accept staff invitation", exact: true }).click();
    await expect(client).toHaveURL(/\/login\?returnTo=/);
    expect((await client.request.get("/api/me")).status()).toBe(401);
    await page.reload();
    const staff = page.locator("article").filter({ hasText: invited.email });
    await expect(staff).toContainText("editor");
    await staff.getByLabel("New role").selectOption("support");
    page.once("dialog", (dialog) => void dialog.dismiss());
    await staff.getByRole("button", { name: "Update staff role" }).click();
    await page.reload();
    await expect(staff.getByLabel("New role")).toHaveValue("editor");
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
    async function confirmAddress(){
      const modal=page.getByRole('dialog');
      await modal.getByRole('textbox').fill(invited.email);
      await modal.getByRole('button',{name:'Confirm',exact:true}).click();
    }
    await staff.getByRole("button", { name: "Reset staff MFA", exact: true }).click();
    const [mfaReset] = await Promise.all([
      page.waitForResponse(response=>response.url().includes('/api/staff/')&&response.url().endsWith('/recovery')&&response.request().method()==='POST'&&response.request().postDataJSON()?.action==='reset_mfa'),
      confirmAddress(),
    ]);
    expect(mfaReset.ok()).toBe(true);
    await expect(page.getByRole("status")).toContainText("server confirmed");
    await staff.getByLabel("New role").selectOption("");
    await staff.getByRole("button", { name: "Update staff role" }).click();
    await confirmAddress();
    await expect(staff).toHaveCount(0);
    await page.reload();
    await expect(staff).toHaveCount(0);
  } finally {
    await other.close();
  }
});
