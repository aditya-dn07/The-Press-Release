import {test,expect,type Page} from "@playwright/test";
import {randomUUID} from "node:crypto";
import {readdirSync,readFileSync} from "node:fs";
import {join} from "node:path";
import AxeBuilder from "@axe-core/playwright";
const password=randomUUID()+randomUUID();
async function login(page:Page,email:string,target="/reader"){
  await page.goto("/login?returnTo="+encodeURIComponent(target));
  await page.getByLabel("Email",{exact:true}).fill(email);await page.getByLabel("Password",{exact:true}).fill(password);
  await page.getByRole("button",{name:"Log in",exact:true}).click();await expect(page).toHaveURL(target);
}
test.beforeEach(async({context,baseURL})=>{
  const origin=new URL(baseURL!).origin;
  await context.route("**/*",route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());
});
test("Reader registration, saves, follows, preferences, cross-device privacy and outage",async({page,browser,baseURL})=>{
  test.setTimeout(180000);
  const email=randomUUID()+"@example.invalid";
  await page.goto("/register");await page.getByLabel("Display name").fill("Local Reader");
  await page.getByLabel("Email",{exact:true}).fill(email);await page.getByLabel("Password",{exact:true}).fill(password);
  await expect(page.getByRole("checkbox")).not.toBeChecked();
  await page.getByRole("button",{name:"Register",exact:true}).click();await expect(page.getByRole("main").getByRole("status")).toContainText("verification link");
  const outbox=process.env.READER_TEST_OUTBOX!;
  const msg=readdirSync(outbox).map(name=>JSON.parse(readFileSync(join(outbox,name),"utf8"))).find(m=>m.to===email);
  await page.goto("/verify-email#"+new URL(msg.url).hash.slice(1));await page.getByRole("button",{name:"Verify email",exact:true}).click();
  await expect(page.getByRole("main").getByRole("status")).toContainText("Email verified");
  await login(page,email,"/press-releases");
  const menu=page.getByRole("button",{name:"Open menu",exact:true}),mobileMenu=await menu.isVisible();
  if(mobileMenu)await menu.click();
  await expect(page.getByRole("navigation",{name:"Account"})).toContainText("Local Reader");
  if(mobileMenu)await page.getByRole("button",{name:"Close menu",exact:true}).click();
  const save=page.locator("button[data-save]").first(),slug=await save.getAttribute("data-save");
  await save.click();await expect(save).toHaveAttribute("aria-pressed","true");
  await page.goto("/press-releases/demo-bulletin-01");
  await expect(page.locator("button[data-save='demo-bulletin-01']")).toHaveAttribute("aria-pressed","false");
  await page.locator("button[data-save='demo-bulletin-01']").click();await expect(page.locator("button[data-save='demo-bulletin-01']")).toHaveAttribute("aria-pressed","true");
  for(const route of ["/newsroom/demo-field-studio","/industries/technology","/locations/auckland"]){
    await page.goto(route);const follow=page.getByRole("button",{name:"Follow",exact:true});await follow.click();
    await expect(page.getByRole("button",{name:"Following",exact:true})).toHaveAttribute("aria-pressed","true");
  }
  await page.goto("/reader/preferences");await page.getByLabel("Alert frequency").selectOption("weekly");
  await page.getByRole("button",{name:"Save preferences"}).click();await expect(page.getByRole("main").getByRole("status")).toContainText("saved");
  await page.goto("/reader");await expect(page.getByText("2 saved · 3 followed")).toBeVisible();
  await expect(page.getByRole("main").getByRole("listitem").first()).toBeVisible();
  const other=await browser.newContext({baseURL});const second=await other.newPage();
  try{
    await login(second,email,"/reader/saved");await expect(second.getByRole("main").getByRole("listitem")).toHaveCount(2);
    await page.goto("/reader/saved");await page.getByRole("button",{name:"Remove",exact:true}).first().click();
    await expect(page.getByRole("main").getByRole("listitem")).toHaveCount(1);await second.reload();
    await expect(second.getByRole("main").getByRole("listitem")).toHaveCount(1);
  }finally{await other.close();}
  await page.goto("/press-releases/"+slug);await page.locator("button[data-save='"+slug+"']").waitFor();
  const before=await page.locator("button[data-save='"+slug+"']").getAttribute("aria-pressed");
  await page.route("**/api/reader/saved/*",route=>route.fulfill({status:503,body:"{}"}));
  await page.locator("button[data-save='"+slug+"']").click();
  await expect(page.getByText("Save failed. Please retry.")).toBeVisible();
  await expect(page.locator("button[data-save='"+slug+"']")).toHaveAttribute("aria-pressed",before!);
  await page.unroute("**/api/reader/saved/*");
  for(const path of ["/reader","/reader/saved","/reader/following","/reader/preferences","/reader/profile"]){
    await page.goto(path);await expect(page.getByText("Loading…",{exact:true})).toHaveCount(0);
    const violations=(await new AxeBuilder({page}).withTags(["wcag2a","wcag2aa","wcag21a","wcag21aa"]).analyze()).violations.map(v=>v.id+" "+v.nodes.map(n=>n.target.join(" ")).join(", "));
    expect(violations,path).toEqual([]);
  }
});
test("guest save resumes after login, signed-out protection and redirect validation",async({page})=>{
  test.setTimeout(120000);
  for(const path of ["/reader","/reader/saved","/reader/profile","/reader/preferences","/reader/following"]){
    await page.goto(path);await expect(page).toHaveURL(/\/login\?/);
  }
  // Create a verified account through the same existing HTTP identity contract.
  const email=randomUUID()+"@example.invalid";
  await page.goto("/register");await page.getByLabel("Display name").fill("Guest Reader");await page.getByLabel("Email",{exact:true}).fill(email);await page.getByLabel("Password",{exact:true}).fill(password);
  await page.getByRole("button",{name:"Register",exact:true}).click();await expect(page.getByRole("main").getByRole("status")).toContainText("verification link");
  const msg=readdirSync(process.env.READER_TEST_OUTBOX!).map(n=>JSON.parse(readFileSync(join(process.env.READER_TEST_OUTBOX!,n),"utf8"))).find(m=>m.to===email);
  await page.goto("/verify-email#"+new URL(msg.url).hash.slice(1));await page.getByRole("button",{name:"Verify email",exact:true}).click();await expect(page.getByRole("main").getByRole("status")).toContainText("verified");
  await page.goto("/press-releases/demo-bulletin-05");await page.locator("button[data-save='demo-bulletin-05']").click();await expect(page).toHaveURL(/save=demo-bulletin-05/);
  await page.getByLabel("Email",{exact:true}).fill(email);await page.getByLabel("Password",{exact:true}).fill(password);await page.getByRole("button",{name:"Log in",exact:true}).click();
  await expect(page).toHaveURL("/press-releases/demo-bulletin-05");await expect(page.locator("button[data-save='demo-bulletin-05']")).toHaveAttribute("aria-pressed","true");
  for(const target of ["https://evil.example","//evil.example","/\\evil.example","/%2f%2fevil.example","/%255cevil.example"]){
    await page.goto("/login?returnTo="+encodeURIComponent(target));
    await page.getByLabel("Email",{exact:true}).fill(email);await page.getByLabel("Password",{exact:true}).fill(password);
    await page.getByRole("button",{name:"Log in",exact:true}).click();await expect(page).toHaveURL("/reader");
  }
});
test("authentication routes pass axe smoke",async({page})=>{
  for(const path of ["/login","/register","/verify-email","/forgot-password","/reset-password"]){
    await page.goto(path);
    expect((await new AxeBuilder({page}).withTags(["wcag2a","wcag2aa","wcag21a","wcag21aa"]).analyze()).violations.map(v=>v.id),path).toEqual([]);
  }
});
