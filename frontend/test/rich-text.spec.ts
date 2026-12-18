import {expectSubmission} from "./submission";
import {test,expect,type Page,type Locator} from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import {createRequire} from "node:module";
import {join} from "node:path";
import {tmpdir} from "node:os";
import {actor,addImage,database,mutate,owner,step} from "./media-support";
import {pasteHTML} from "./rich-clipboard";

async function signInStaff(page:Page,origin:string){
  const staff=await actor(page,origin);
  await database(async db=>{
    await db.query(`INSERT INTO staff_assignment("userId",role) SELECT id,'administrator' FROM auth_user WHERE email=$1`,[staff.email]);
  });
  await page.goto("/admin");
  await page.getByRole("button",{name:"Set up authenticator"}).click();
  const main=page.getByRole("main");
  const uri=await main.getByLabel("Authenticator setup URI").inputValue();
  const {URI}=createRequire(join(process.cwd(),"package.json"))("../backend/node_modules/otpauth");
  await main.getByLabel("Verification code").fill(URI.parse(uri).generate());
  await main.getByRole("button",{name:"Confirm enrolment"}).click();
  const backup=await page.locator(".notice code").first().textContent();
  await main.getByLabel("Use a backup code").check();
  await main.getByLabel("Verification code").fill(backup!);
  await main.getByRole("button",{name:"Verify MFA",exact:true}).click();
  await expect(page).toHaveURL("/admin");
  return (await (await page.request.get("/api/admin/context")).json()).userId;
}
async function audit(page:Page,selector:string,label:string,width:number){
  await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  const result=await new AxeBuilder({page}).include(selector).withTags(["wcag2a","wcag2aa","wcag21a","wcag21aa"]).analyze();
  expect(result.violations.map(v=>({id:v.id,targets:v.nodes.map(n=>n.target)}))).toEqual([]);
  await page.locator(selector+" .rich-scroll").evaluate(el=>{el.scrollLeft=0;});
  await page.locator(selector).screenshot({path:join(tmpdir(),"tpr-rich-"+label+"-"+width+".png"),
    style:".mast,.skip-link{visibility:hidden!important}.rich-toolbar{position:static!important}"});
}
async function article(copy:Locator){
  await expect(copy.locator("th").first()).toHaveText("District");
  await expect(copy.locator(":scope > p").filter({hasText:"More survey results will follow."})).toHaveCount(1);
  await expect(copy.locator("table")).not.toContainText("More survey results");
  await expect(copy.locator("th").first()).toHaveAttribute("scope","col");
  await expect(copy.locator("figure img")).toHaveAttribute("alt","Harbour survey team");
  await expect(copy.locator("figcaption")).toContainText("Saved caption · Local fixture");
  await expect(copy.locator("a")).toHaveAttribute("rel","noopener noreferrer nofollow ugc");
  for(const tag of ["strong","em","u","s","code","h2","h3","h4","blockquote","hr","ul","ol","ul ul"]){
    await expect(copy.locator(tag).first()).toBeVisible();
  }
}
test("rich story from keyboard and Word paste through autosave, review and publication",async({page,baseURL,browser},info)=>{
  test.setTimeout(180000);
  page.setDefaultTimeout(12000);
  const width=info.project.name==="mobile"?360:1280,origin=new URL(baseURL!).origin;
  await page.setViewportSize({width,height:860});
  await page.emulateMedia({reducedMotion:"reduce"});
  const problems:string[]=[];
  page.on("pageerror",error=>problems.push(error.message));
  page.on("console",m=>{if(/hydration|hydrating/i.test(m.text()))problems.push(m.text());});
  await page.context().route("**/*",route=>{
    if(new URL(route.request().url()).origin===origin)return route.continue();
    problems.push("Third-party request");
    return route.abort();
  });
  const a=await owner(page,origin);
  await addImage(page,a,"Harbour survey team");
  const withCover=await addImage(page,a,"Regional survey cover");
  const path="/publisher/releases/"+a.id,api="client/releases/"+a.id;
  await page.goto(path+"/edit");
  const feature=page.getByRole("region",{name:"Featured image",exact:true});
  await feature.getByRole("combobox",{name:"Card image",exact:true}).selectOption(withCover.images[1].id);
  await expect(feature.getByText("Media saved.")).toBeVisible();
  await expect(feature.getByRole("img",{name:"Regional survey cover"})).toBeVisible();
  await feature.screenshot({path:join(tmpdir(),"tpr-feature-"+width+".png")});
  await step(page,1);
  const story=page.getByRole("textbox",{name:"Story body",exact:true});
  const tools=page.locator(".rich-story"),button=(name:string)=>tools.getByRole("button",{name,exact:true});
  await story.press("Control+a");
  await page.keyboard.insertText("Opening paragraph");
  await button("Insert table").click();
  await page.getByRole("button",{name:"Add table"}).click();
  await expect(story.locator(":scope > p").last()).toBeEmpty();
  await button("Paragraph after table").click();
  await page.keyboard.insertText("After the table");
  await story.locator("th").first().click();
  await page.keyboard.press("Control+Enter");
  await page.keyboard.insertText("Second paragraph");
  await story.locator("td").last().click();
  await page.keyboard.press("Enter");
  await page.keyboard.insertText("First paragraph");
  await expect(story.locator(":scope > p")).toHaveText(["Opening paragraph","First paragraph","Second paragraph","After the table"]);
  await story.press("Control+a");
  await page.keyboard.insertText("Keyboard editing");
  await story.press("Control+a");
  await story.press("Control+b");
  await expect(story.locator("strong")).toHaveText("Keyboard editing");
  await story.press("Control+k");
  await page.getByLabel("Link address").fill("javascript:alert(1)");
  await expect(button("Apply link")).toBeDisabled();
  await page.getByLabel("Link address").fill("mailto:press@example.org");
  await page.keyboard.press("Enter");
  await expect(story.locator("a")).toHaveAttribute("href","mailto:press@example.org");
  await story.press("Control+z");
  await expect(story.locator("a")).toHaveCount(0);
  await story.press("Control+Shift+z");
  await expect(story.locator("a")).toHaveCount(1);
  await page.getByRole("button",{name:"Preview and submit",exact:true}).click();
  await page.getByRole("button",{name:"Edit Story to contain 50–800 words"}).click();
  await expect(story).toContainText("Keyboard editing");
  await story.press("Alt+F10");
  await expect(tools.locator('[role="toolbar"] :focus')).toHaveCount(1);
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("Escape");
  await expect(story).toBeFocused();
  await story.press("Control+a");
  await pasteHTML(story,`<h2>Regional research</h2><p class="MsoNormal" style="font-family:Arial">
    <span style="font-weight:700;color:red">Harbour survey</span> by <em>local researchers</em> shows <u>steady</u> improvement in <s>2023</s> 2026. Reference <code>NZ126</code>.
    <a href="https://example.org/survey" onmouseover="alert(1)">Read the report</a>.
    <!--hidden--><img src="https://example.org/blocked" onerror="alert(1)"><script>throw Error()</script></p>
    <h3>Results</h3><blockquote><p>The new findings show how communities can work together on the coast.</p></blockquote>
    <h4>Next steps</h4><ul><li>New sites<ul><li>North coast</li></ul></li><li>More stations</li></ul>
    <ol><li>Test equipment</li><li>Publish reports</li></ol><hr>
    <p>Field work continues as our community teams prepare to publish a second report with the university.</p>
    <p>Local groups are invited to the autumn workshop to discuss the results and plan further research.</p>`);
  await expect(story.locator("h2")).toHaveText("Regional research");
  await expect(story.locator("img,script,[style],.MsoNormal,[onmouseover]")).toHaveCount(0);
  await story.press("Control+End");
  await story.press("Enter");
  await page.keyboard.insertText("Survey locations");
  await story.press("Home");
  await button("Insert table").click();
  await page.getByLabel("Columns",{exact:true}).fill("3");
  await page.getByRole("button",{name:"Add table"}).click();
  await button("+ Row").click();
  await expect(story.locator("tr")).toHaveCount(4);
  await story.locator("td").first().click();
  await button("− Row").click();
  await button("+ Column").click();
  await button("− Column").click();
  await button("Header row").click();
  await expect(story.locator("th")).toHaveCount(0);
  await button("Header row").click();
  await expect(story.locator("th")).toHaveCount(3);
  await story.locator("th").first().click();
  for(const value of ["District","Sites","Trend","Auckland","25","Stable","Wellington","18","Growing"]){
    await page.keyboard.insertText(value);
    if(value!=="Growing")await page.keyboard.press("Tab");
  }
  await page.keyboard.press("Tab");
  await page.keyboard.insertText("More survey results will follow.");
  await expect(story.locator("table")).not.toContainText("More survey results");
  await expect(story.locator(":scope > p").last()).toHaveText("Survey locations");
  await story.press("Control+End");
  await button("Insert uploaded image").click();
  await button("Harbour survey team").click();
  await expect(story.locator("img")).toBeVisible();
  await expect(page.getByRole("status").filter({hasText:/^Saved$/})).toBeVisible({timeout:12000});
  expect(await story.evaluate(el=>el.scrollWidth<=el.clientWidth)).toBe(true);
  await audit(page,".rich-story","editor",width);
  const draft=await (await page.request.get("/api/"+api)).json();
  expect(draft.bodyRich.contentFormat).toBe(1);
  expect(draft.body).toContain("Regional research");
  expect(draft.body).not.toContain("https:");
  expect(JSON.stringify(draft.bodyRich)).not.toMatch(/MsoNormal|onerror|onmouseover|hidden|font-weight|blocked|script>/);
  await page.getByRole("button",{name:"Preview and submit",exact:true}).click();
  await page.getByText("Preview current story",{exact:true}).click();
  await article(page.locator(".rich-preview .rich-copy"));
  const share=await mutate(page,a.headers,api+"/shares",{hours:24});
  for(const route of [path+"/preview","/preview/"+share.token]){
    await page.goto(route);
    await article(page.locator(".story .rich-copy:visible"));
  }
  await page.goto(path+"/edit");
  await step(page,6);
  for(const box of await page.getByRole("group",{name:"Required declarations"}).getByRole("checkbox").all())await box.check();
  await page.getByRole("button",{name:"Submit for review",exact:true}).click();
  await expectSubmission(page);
  await page.goto(path+"/versions/1");
  await article(page.locator(".story .rich-copy:visible"));

  const context=await browser.newContext({baseURL});
  try{
    const staff=await context.newPage(),id=await signInStaff(staff,origin);
    staff.setDefaultTimeout(12000);
    await staff.setViewportSize({width,height:860});
    await staff.emulateMedia({colorScheme:"dark"});
    await staff.goto("/admin/articles/"+draft.slug);
    const preview=staff.getByRole("article");
    const hero=preview.getByRole("img",{name:"Regional survey cover"});
    await expect(hero).toBeVisible();
    await hero.evaluate((image:HTMLImageElement)=>image.decode());
    await article(preview.locator(".story .rich-copy"));
    await audit(staff,"article .story","admin",width);
    await staff.goto("/admin/releases/"+a.id);
    await article(staff.locator(".story .rich-copy:visible").first());
    await staff.getByRole("main").getByLabel("Assigned reviewer").selectOption(id);
    await staff.getByRole("button",{name:"Start review",exact:true}).click();
    await staff.getByRole("main").getByText("Suggest an inline edit",{exact:true}).click();
    await staff.getByRole("main").getByLabel("Quoted passage").fill("Regional research");
    await staff.getByRole("main").getByLabel("Suggested replacement").fill("Regional findings");
    await staff.getByRole("main").getByLabel("Review comment or reason").fill("Please clarify the heading for readers.");
    await staff.getByRole("button",{name:"Record review decision"}).click();
    await expect(staff.getByRole("main").getByText("Changes Requested",{exact:true})).toBeVisible();
    await page.goto(path+"/edit");await step(page,1);
    await page.getByRole("button",{name:"Apply suggestion to draft"}).click();
    await expect(story.locator("h2")).toHaveText("Regional findings");
    await step(page,6);
    for(const box of await page.getByRole("group",{name:"Required declarations"}).getByRole("checkbox").all())await box.check();
    await page.getByRole("button",{name:"Resubmit",exact:true}).click();
    await expectSubmission(page);
    await staff.reload();
    await staff.getByRole("main").getByLabel("Assigned reviewer").selectOption(id);
    await staff.getByRole("button",{name:"Start review",exact:true}).click();
    await expect(staff.getByRole("main").getByLabel("Review outcome")).toBeVisible();
    await staff.getByRole("main").getByText("Compare version 1 with version 2",{exact:true}).click();
    await expect(staff.locator("del.rich-diff h2")).toHaveText("Regional research");
    await expect(staff.locator("ins.rich-diff h2")).toHaveText("Regional findings");
    for(const label of ["Factual and newsworthy content checked","Rights, attribution and media checked","Links and safety checked","Classification and organisation checked"])await staff.getByRole("main").getByLabel(label).check();
    staff.on("dialog",dialog=>void dialog.accept());
    await staff.getByRole("button",{name:"Approve article"}).click();
    await staff.getByRole("button",{name:"Publish now",exact:true}).click();
    await expect(staff.getByRole("main").getByText("Published",{exact:true})).toBeVisible();
  }finally{await context.close();}
  await page.goto("/press-releases/"+draft.slug);
  const copy=page.locator(".story .rich-copy:visible");
  await article(copy);
  await expect(copy.locator("h2")).toHaveText("Regional findings");
  expect(await copy.locator("img").evaluate(async (image:HTMLImageElement)=>{await image.decode();return image.naturalWidth;})).toBeGreaterThan(0);
  await audit(page,".story .rich-copy","public",width);
  const palette=()=>copy.locator(":scope, p, a, th, td, blockquote, code, figcaption").evaluateAll(nodes=>
    nodes.map(node=>{const style=getComputedStyle(node);return [style.color,style.backgroundColor,style.borderColor];}));
  const light=await palette();
  await page.emulateMedia({media:"screen",colorScheme:"dark"});
  await page.waitForFunction(()=>matchMedia("(prefers-color-scheme: dark)").matches);
  await expect.poll(palette,{message:"The article keeps its light palette with dark OS preferences"}).toEqual(light);
  const contrast=await new AxeBuilder({page}).include(".story .rich-copy").withRules(["color-contrast"]).analyze();
  expect(contrast.violations.map(v=>v.nodes.map(n=>n.target))).toEqual([]);
  await page.emulateMedia({media:"print"});
  await expect(copy).toHaveCSS("color","rgb(0, 0, 0)");
  expect(await copy.locator(".rich-scroll").evaluate(el=>el.scrollWidth<=el.clientWidth)).toBe(true);
  await page.emulateMedia({media:"screen"});
  const rss=await (await page.request.get("/feed.xml")).text();
  expect(rss).toContain("&lt;h2&gt;Regional findings");
  expect(rss).toContain("&lt;table&gt;");
  expect(rss).toContain("Harbour survey team");
  expect(rss).not.toContain("/api/client/");
  expect(await page.locator('script[type="application/ld+json"]').allTextContents()).toEqual(expect.arrayContaining([expect.stringContaining("Regional findings")]));
  await page.goto("/press-releases");
  const cover=page.locator("article.press-card").filter({has:page.locator('a[data-release="'+draft.slug+'"]')})
    .getByRole("img",{name:"Regional survey cover"});
  await cover.scrollIntoViewIfNeeded();
  await cover.evaluate((image:HTMLImageElement)=>image.decode());
  await expect(cover).toBeVisible();
  expect(problems).toEqual([]);
});
