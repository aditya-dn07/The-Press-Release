import {expect,test} from "@playwright/test";
import axe from "axe-core";

declare global { interface Window { axe: typeof axe } }

test.beforeEach(async({context,baseURL})=>{
  const origin=new URL(baseURL!).origin;
  await context.route("**/*",route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());
});
const routes=["/","/article","/press-releases","/featured","/industries","/industries/technology","/locations",
  "/locations/auckland","/locations/city-auckland-auckland","/newsroom/demo-field-studio","/press-releases/demo-bulletin-36",
  "/how-it-works","/why-us","/pricing","/faqs","/contact","/terms","/privacy","/editorial-guidelines"];
test("public navigation, canonical URLs and landmarks work on every route",async({page})=>{
  test.setTimeout(120000);
  for(const path of routes){
    await page.goto(path);
    await expect(page.locator("a[href='#']")).toHaveCount(0);
    await expect(page.getByRole("main")).toHaveCount(1);
    const canonical=await page.locator("link[rel=canonical]").getAttribute("href");
    expect(new URL(canonical!).pathname).toBe(path==="/article"?"/press-releases":path);
    await expect(page.locator("meta[property='og:title']")).toHaveCount(1);
    await expect(page.locator("meta[name='twitter:card']")).toHaveCount(1);
    const header=page.getByRole("banner");
    const account=header.getByRole("navigation",{name:"Account"});
    const reader=account.getByRole("link",{name:"Reader Login",exact:true});
    const publisher=account.getByRole("link",{name:"Publisher Login",exact:true});
    await expect(account.getByRole("link")).toHaveCount(2);
    await expect(reader).toBeVisible();
    await expect(reader).toHaveAttribute("href","/login");
    await expect(publisher).toBeVisible();
    await expect(publisher).toHaveAttribute("href","/publisher/login");
    await expect(header.getByRole("link",{name:"Submit Release",exact:true})).toHaveCount(0);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  }
});
test("every seeded archive card resolves to its own article across all pages",async({page})=>{
  test.setTimeout(150000);
  await page.goto("/press-releases");
  const cards=new Map<string,string>();
  for(;;){
    const batch=await page.locator("a[data-release]").evaluateAll(links=>links.map(l=>[l.getAttribute("href")!,l.textContent!.trim()]));
    for(const [href,title] of batch){expect(cards.has(href)).toBe(false);cards.set(href,title);}
    const next=page.getByRole("link",{name:"Next page"});
    if(!await next.count())break;
    const destination=new URL((await next.getAttribute("href"))!,page.url()).href;
    const previousFirst=batch[0][0];
    await next.click();
    await expect(page).toHaveURL(destination);
    await expect(page.locator("a[data-release]").first()).not.toHaveAttribute("href",previousFirst);
  }
  expect(cards.size).toBe(36);
  for(const [href,title] of cards){
    expect((await page.goto(href))?.status()).toBe(200);
    await expect(page.getByRole("heading",{level:1})).toHaveText(title);
    await expect(page.getByText("Demo content",{exact:true}).first()).toBeVisible();
    await expect(page.locator('meta[name="robots"]').first()).toHaveAttribute("content",/noindex/);
    const article=JSON.parse((await page.locator('script[data-story][type="application/ld+json"]').textContent())!);
    expect(article.headline).toBe(title);expect(article["@type"]).toBe("NewsArticle");
  }
});
test("combines shareable filters and header search, follows a visible card and handles empty results",async({page})=>{
  await page.goto("/");
  const menu=page.getByRole("button",{name:"Open menu",exact:true});
  if(await menu.isVisible())await menu.click();
  await page.getByRole("searchbox",{name:"Search releases"}).fill("fieldwork");
  await page.getByRole("button",{name:"Search",exact:true}).click();
  await expect(page).toHaveURL(/q=fieldwork/);
  await page.getByRole("combobox",{name:"Industry",exact:true}).selectOption("agriculture");
  await page.getByRole("combobox",{name:"Region",exact:true}).selectOption("waikato");
  await page.getByLabel("From",{exact:true}).fill("2026-02-01");
  await page.getByLabel("To",{exact:true}).fill("2026-02-01");
  await page.getByRole("button",{name:"Apply filters"}).click();
  await expect(page).toHaveURL(/industry=agriculture/);
  await expect(page.locator("a[data-release]")).toHaveCount(1);
  await page.reload();
  await page.locator("a[data-release]").click();
  await expect(page).toHaveURL(/demo-bulletin-01$/);
  await page.goto("/press-releases?q=unmatchableword");
  await expect(page.getByText("No releases match this selection.")).toBeVisible();
});
test("Clear filters resets applied selections and unsaved edits along with the results",async({page})=>{
  await page.goto("/press-releases?industry=agriculture&sort=oldest");
  const industry=page.getByRole("combobox",{name:"Industry",exact:true});
  const sort=page.getByRole("combobox",{name:"Sort by",exact:true});
  const keywords=page.getByRole("searchbox",{name:"Keywords"});
  const clear=page.getByRole("link",{name:"Clear filters"});
  await expect(industry).toHaveValue("agriculture");
  await expect(sort).toHaveValue("oldest");
  await keywords.fill("unsent");
  await clear.click();
  await expect(page).toHaveURL(/\/press-releases$/);
  await expect(industry).toHaveValue("");
  await expect(sort).toHaveValue("");
  await expect(keywords).toHaveValue("");
  await expect(page.locator("a[data-release]").first()).toBeVisible();
  await industry.selectOption("agriculture");
  await clear.click();
  await expect(industry).toHaveValue("");
});
test("XML is well formed, contains only visible records, and private pages return HTTP 404",async({page,request})=>{
  for(const route of ["/feed.xml","/industries/technology/feed.xml","/locations/auckland/feed.xml","/locations/city-waikato-hamilton/feed.xml","/sitemap.xml"]){
    const res=await request.get(route);expect(res.status()).toBe(200);
    const xml=await res.text();
    const doc=await page.evaluate(text=>{const d=new DOMParser().parseFromString(text,"application/xml");
      return {error:d.querySelector("parsererror")?.textContent,root:d.documentElement.localName,
        titles:[...d.querySelectorAll("item title")].map(t=>t.textContent),links:[...d.querySelectorAll("loc,item link")].map(t=>t.textContent)};},xml);
    expect(doc.error).toBeUndefined();expect(doc.links.length).toBeGreaterThan(0);expect(xml).not.toContain("demo-private-");
    expect(doc.links.every(link=>!link.includes("/press-releases/edge-"))).toBe(true);
    expect(doc.links.some(link=>/newsroom\/edge-(suspended|denied)/.test(link))).toBe(false);
    if(route==="/feed.xml"){expect(doc.titles.some(t=>t.includes(']]>')&&t.includes('<spring>')&&t.includes('"estuaries"')&&t.includes('&')&&t.includes("reader's"))).toBe(true);expect(doc.links).toHaveLength(36);}
    if(route==="/sitemap.xml"){expect(doc.root).toBe("urlset");expect(doc.links.filter(l=>l.includes("/press-releases/demo-bulletin-"))).toHaveLength(36);}
  }
  expect((await request.get("/robots.txt")).status()).toBe(200);
  for(const status of ["draft","submitted","inreview","changesrequested","resubmitted","approved","scheduled","rejected","withdrawn"]){
    expect((await request.get("/press-releases/demo-private-"+status)).status()).toBe(404);
  }
  for(const slug of ["future","suspended","denied"])expect((await request.get("/press-releases/edge-"+slug)).status()).toBe(404);
  expect((await request.get("/locations/unlisted/feed.xml")).status()).toBe(404);
});
test("contact reports successful delivery and server validation failure",async({page})=>{
  await page.goto("/contact");
  const fill=async()=>{await page.getByLabel("Your name").fill("Test visitor");await page.getByLabel("Email address").fill("test@example.invalid");
    await page.getByLabel("Message",{exact:true}).fill("An enquiry from the local browser test.");await page.getByRole("checkbox").check();};
  await fill();await page.getByRole("button",{name:"Send message"}).click();
  await expect(page.getByRole("status")).toContainText("received");
  await fill();
  await page.locator("input[name=website]").evaluate(el=>(el as HTMLInputElement).value="filled");
  await page.getByRole("button",{name:"Send message"}).click();
  await expect(page.getByRole("main").getByRole("alert")).toContainText("Check your name");
});
test("axe WCAG A/AA smoke across public templates",async({page})=>{
  test.setTimeout(180000);
  const findings:string[]=[];
  for(const path of routes.filter(p=>p!=="/article")){
    await page.goto(path);await page.addScriptTag({content:axe.source});
    const violations=await page.evaluate(async()=>{
      const result=await window.axe.run(document,{runOnly:{type:"tag",values:["wcag2a","wcag2aa","wcag21a","wcag21aa"]}});
      return result.violations.map(v=>v.id+" "+v.nodes.map(n=>n.target.join(" ")).join(", "));
    });
    findings.push(...violations.map(v=>path+" "+v));
  }
  expect(findings).toEqual([]);
});

test("highlights search matches, retains sort and shows sharing and newsroom information",async({page})=>{
  await page.goto('/press-releases?q=estuaries');
  await expect(page.locator('.press-card mark').first()).toHaveText(/estuaries/i);
  await page.getByRole('combobox',{name:'Sort by',exact:true}).selectOption('oldest');
  await page.getByRole('button',{name:'Apply filters'}).click();
  await expect(page).toHaveURL(/sort=oldest/);
  await page.locator('a[data-release]').first().click();
  await expect(page.getByText('Published by',{exact:true})).toBeVisible();
  await expect(page.getByRole('button',{name:'Share release'})).toBeVisible();
  await expect(page.getByRole('button',{name:'Print',exact:true})).toBeVisible();
  await page.emulateMedia({media:'print'});
  await expect(page.locator('.story-tools')).toBeHidden();
  await expect(page.locator('article.story')).toBeVisible();
});
