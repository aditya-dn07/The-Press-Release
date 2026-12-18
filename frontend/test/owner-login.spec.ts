import {sample} from "./media-support";
import {pasteHTML} from "./rich-clipboard";
import {test,expect} from '@playwright/test';
import {randomUUID} from 'node:crypto';
import {mkdirSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import AxeBuilder from '@axe-core/playwright';
const directory=join(tmpdir(),'tpr-owner-password-20261216');mkdirSync(directory,{recursive:true});
test.beforeEach(async({context,baseURL})=>{const origin=new URL(baseURL!).origin;await context.route('**/*',route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());});

test('a throttled queue refresh keeps the rendered queue and retries after the limit',async({page,baseURL})=>{
  const origin=new URL(baseURL!);
  if(origin.hostname!=='127.0.0.1')throw Error('Local test site required');
  const login=await page.request.post('/api/auth/staff-login',{headers:{Origin:origin.origin},data:{email:process.env.OWNER_TEST_EMAIL,password:process.env.OWNER_TEST_PASSWORD}});
  expect(login.status()).toBe(200);
  await page.goto('/admin/review');
  const search=page.getByRole('searchbox',{name:'Search submissions'});
  await expect(search).toBeVisible();
  let throttledAt=0,requests=0;
  await page.route('**/api/admin/releases?*',route=>{
    if(route.request().method()!=='GET')return route.continue();
    if(++requests!==1)return route.fallback();
    throttledAt=Date.now();
    return route.fulfill({status:429,headers:{'Retry-After':'3'},json:{code:'rate_limited',message:'Too many requests'}});
  });
  await page.getByRole('button',{name:'Refresh queue',exact:true}).click();
  const retry=page.getByRole('button',{name:'Retry queue',exact:true});
  await expect(retry).toBeVisible();
  await expect(page.locator('#review-queue').getByRole('alert')).toContainText('Too many requests. Try again in');
  await expect(search).toBeVisible();
  await retry.click();
  expect(requests).toBe(1);
  await expect.poll(()=>Date.now()-throttledAt).toBeGreaterThanOrEqual(3000);
  await retry.click();
  await expect(retry).toHaveCount(0);
  await expect(search).toBeVisible();
  expect(requests).toBe(2);
});

test('environment owner signs in without codes, uses every admin tab and edits taxonomy, then logs out',async({page},info)=>{
  test.setTimeout(120000);
  const email=process.env.OWNER_TEST_EMAIL!,password=process.env.OWNER_TEST_PASSWORD!;
  expect(email.endsWith('@example.invalid')).toBe(true);expect(password.length).toBeGreaterThanOrEqual(12);
  await page.goto('/admin/login');await page.getByLabel('Email',{exact:true}).fill(email);await page.getByLabel('Password',{exact:true}).fill(password);
  await page.getByRole('button',{name:'Log in',exact:true}).click();await expect(page).toHaveURL('/admin');
  const me=await (await page.request.get('/api/me')).json();expect(me.session).toMatchObject({restricted:false,assuranceLevel:'password',mfaVerifiedAt:null,passwordOnlyAdmin:true});
  const extraReads:string[]=[];
  page.on('request',request=>{
    const path=new URL(request.url()).pathname;
    if(request.method()==='GET'&&['/api/admin/staff','/api/admin/organisations'].includes(path))extraReads.push(path);
  });
  for(const width of info.project.name==='desktop'?[1280,768]:[360,390]){
    await page.setViewportSize({width,height:900});
    const paths=width===768?['/admin','/admin/staff']:['/admin','/admin/review','/admin/organisations','/admin/taxonomy','/admin/guidelines','/admin/readers','/admin/staff','/admin/audit'];
    for(const path of paths){
      expect((await page.goto(path))?.status()).toBe(200);await expect(page.getByRole('main').getByRole('heading',{level:1})).toBeVisible();
      await expect(page.getByText('Loading…',{exact:true})).toHaveCount(0);await expect(page.getByText('Loading queue…',{exact:true})).toHaveCount(0);expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
      await expect(page.getByRole('button',{name:'Set up authenticator',exact:true})).toHaveCount(0);
      await expect(page.getByRole('complementary').getByRole('link',{name:'Security',exact:true})).toHaveCount(0);
      if(path==='/admin/review'){
        const menu=page.locator('.desk-account summary');
        await menu.click();await expect(page.getByRole('button',{name:'Sign out',exact:true})).toBeVisible();
        await menu.press('Escape');await expect(menu).toBeFocused();
        const columns = page.getByRole('main').getByText('Columns',{exact:true}).filter({visible:true});
        await columns.click();
        await page.getByRole('checkbox',{name:'Reviewer',exact:true}).uncheck();
        await expect(page.getByRole('main').locator('td[data-label="Reviewer"]')).toHaveCount(0);
        await columns.click();
        const sorted=page.waitForResponse(r=>r.url().includes('admin/releases?sort=title&direction=asc')&&r.ok());
        if(width>600)await page.locator('th').getByRole('button',{name:/Release/}).click();
        else await page.getByRole('main').getByLabel('Order by').filter({visible:true}).selectOption('title:asc');
        await sorted;
        await expect(page.getByRole('main').locator('td[data-label="Release"]').first()).toBeVisible();
      }
      if(path==='/admin/staff'){
        const owner=page.getByRole('article').filter({hasText:email});
        await expect(owner.getByRole('combobox',{name:'New role',exact:true})).toBeDisabled();
        for(const name of ['Update staff role','Suspend staff','Send password recovery','Reset staff MFA'])await expect(owner.getByRole('button',{name,exact:true})).toBeDisabled();
        await expect(page.getByRole('combobox',{name:'Staff role',exact:true})).toHaveValue('editor');
        expect((await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze()).violations.map(row=>row.id)).toEqual([]);
      }
      if(path==='/admin'||path==='/admin/staff')await page.screenshot({path:join(directory,path.slice(1).replaceAll('/','-')+'-'+width+'.png'),fullPage:true});
    }
  }
  expect(extraReads).toEqual([]);
  await page.goto('/staff/mfa');await expect(page).toHaveURL('/admin');
  await page.goto('/admin/security');await expect(page).toHaveURL('/admin');
  await page.goto('/admin/taxonomy');const slug='owner-'+randomUUID();
  await page.getByLabel('Category name',{exact:true}).fill('Owner password category');await page.getByLabel('Permanent slug',{exact:true}).fill(slug);
  await page.getByRole('button',{name:'Add category',exact:true}).click();const category=page.getByLabel('Name for '+slug,{exact:true});await expect(category).toHaveValue('Owner password category');
  await expect(page.getByLabel('Category name',{exact:true})).toHaveValue('');
  await expect(page.getByLabel('Permanent slug',{exact:true})).toHaveValue('');
  await page.locator('details').filter({has:category}).locator('summary').click();expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);await category.fill('Updated owner category');
  await page.locator('form').filter({has:category}).getByRole('button',{name:'Save category',exact:true}).click();await expect(page.getByRole('main').getByRole('status')).toContainText('server confirmed');
  await page.reload();await expect(page.getByLabel('Name for '+slug,{exact:true})).toHaveValue('Updated owner category');
  await page.locator('details').filter({has:page.getByLabel('Name for '+slug,{exact:true})}).locator('summary').click();
  await page.getByRole('button',{name:'Delete category Updated owner category',exact:true}).click();
    await page.getByRole('dialog').getByRole('button',{name:'Cancel'}).click();
  await expect(page.getByLabel('Name for '+slug,{exact:true})).toHaveCount(1);
  await page.getByRole('button',{name:'Delete category Updated owner category',exact:true}).click();
    const confirm=page.getByRole('dialog').getByRole('button',{name:'Confirm',exact:true});
    await expect(confirm).toBeDisabled();
    await page.getByRole('dialog').getByRole('textbox').fill(slug);
    await confirm.click();
  await expect(page.getByLabel('Name for '+slug,{exact:true})).toHaveCount(0);
  await page.reload();await expect(page.getByLabel('Name for '+slug,{exact:true})).toHaveCount(0);
  await page.getByRole('button',{name:'Log out',exact:true}).click();await expect(page).toHaveURL('/admin/login');expect((await page.request.get('/api/me')).status()).toBe(401);
});

test('new administration pages fit the viewport and pass the accessibility checks',async({page},info)=>{
  test.setTimeout(120000);
  await page.goto('/admin/login');
  await page.getByLabel('Email',{exact:true}).fill(process.env.OWNER_TEST_EMAIL!);
  await page.getByLabel('Password',{exact:true}).fill(process.env.OWNER_TEST_PASSWORD!);
  await page.getByRole('button',{name:'Log in',exact:true}).click();
  await expect(page).toHaveURL('/admin');
  for(const width of info.project.name==='desktop'?[1280,768]:[360,390]){
    await page.setViewportSize({width,height:900});
    for(const path of ['/admin/pages','/admin/packages','/admin/settings','/admin/subscribers','/admin/reports','/admin/curation']){
      expect((await page.goto(path))?.status()).toBe(200);
      await expect(page.getByRole('main').getByRole('heading',{level:1})).toBeVisible();
      expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),path+' at '+width).toBe(true);
      const results=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze();
      expect(results.violations.map(v=>({id:v.id,nodes:v.nodes.map(n=>n.target)})),path+' at '+width).toEqual([]);
      await page.screenshot({path:join(directory,path.slice(1).replaceAll('/','-')+'-'+width+'.png'),fullPage:true});
    }
  }
});

test('managed terms keep permanent page and feed redirects after a merge',async({page})=>{
  await page.goto('/admin/login');
  await page.getByLabel('Email',{exact:true}).fill(process.env.OWNER_TEST_EMAIL!);
  await page.getByLabel('Password',{exact:true}).fill(process.env.OWNER_TEST_PASSWORD!);
  await page.getByRole('button',{name:'Log in',exact:true}).click();
  await expect(page).toHaveURL('/admin');
  await page.goto('/admin/taxonomy');
  const suffix=randomUUID().slice(0,8);
  const source='press-'+suffix,target='events-'+suffix;
  for(const slug of [source,target]){
    await page.getByLabel('Category name',{exact:true}).fill(slug.replace('-',' '));
    await expect(page.getByLabel('Permanent slug')).toHaveValue(slug);
    await page.getByLabel('SEO title',{exact:true}).fill('Directory '+slug);
    await page.getByRole('button',{name:'Add category',exact:true}).click();
    await expect(page.getByLabel('Name for '+slug,{exact:true})).toHaveCount(1);
  }
  const field=page.getByLabel('Name for '+source,{exact:true});
  await page.locator('details').filter({has:field}).locator('summary').click();
  await page.locator('form').filter({has:field}).getByText('Details & merge').click();
  await page.getByLabel('Merge into').selectOption({label:target.replace('-',' ')+' ('+target+')'});
  await page.getByRole('button',{name:'Merge terms'}).click();
  const modal=page.getByRole('dialog',{name:/Merge /});
  await modal.getByRole('textbox').fill(source);
  await modal.getByRole('button',{name:'Confirm',exact:true}).click();
  await expect(page.getByRole('main').getByRole('status')).toHaveText('Terms merged.');
  for(const ending of ['','/feed.xml']){
    const response=await page.request.get('/industries/'+source+ending,{maxRedirects:0});
    expect(response.status()).toBe(301);
    expect(response.headers().location).toContain('/industries/'+target+ending);
  }
  await page.goto('/industries/'+target);
  await expect(page).toHaveTitle(new RegExp('Directory '+target));
  const sitemap=await (await page.request.get('/sitemap.xml')).text();
  expect(sitemap).toContain('/industries/'+target);expect(sitemap).not.toContain('/industries/'+source);
});

test('owner previews a draft, publishes FAQs and updates the public banner',async({page})=>{
  await page.goto('/admin/login');
  await page.getByLabel('Email',{exact:true}).fill(process.env.OWNER_TEST_EMAIL!);
  await page.getByLabel('Password',{exact:true}).fill(process.env.OWNER_TEST_PASSWORD!);
  await page.getByRole('button',{name:'Log in',exact:true}).click();
  await expect(page).toHaveURL('/admin');
  const copy='Editorial answers '+randomUUID();
  await page.goto('/admin/pages?page=faqs');
  const editor=page.getByRole('textbox',{name:'Page content',exact:true});
  await editor.press("Control+a");
  await pasteHTML(editor,'<p>'+copy+'</p><ul><li><a href="https://example.org/releases">Find local news</a></li></ul>');
  await expect(editor.locator("ul a")).toHaveText("Find local news");
  // The streamed document may still include a hidden copy. Exercise only
  // the form exposed in the accessibility tree, with strict matching.
  await page.getByRole('button',{name:'Add FAQ category',exact:true}).click();
  await page.getByRole('textbox',{name:'Category name',exact:true}).fill('Getting started');
  await page.getByRole('textbox',{name:'Question',exact:true}).fill('Where can I find announcements?');
  await page.getByRole('textbox',{name:'Answer',exact:true}).fill('Explore the latest releases.');
  await page.getByRole('button',{name:'Save draft'}).click();
  await expect(page.getByRole('status')).toContainText('Draft saved');
  expect(await (await page.request.get('/faqs')).text()).not.toContain(copy);
  await page.getByRole('button',{name:'Preview',exact:true}).click();
  await expect(page.getByRole('dialog')).toContainText(copy);
  await expect(page.getByRole("dialog").locator("ul a")).toHaveAttribute("href","https://example.org/releases");
  await page.keyboard.press('Escape');
  await page.getByRole('button',{name:'Publish page'}).click();
  await expect(page.getByRole('status')).toContainText('Published revision');
  await page.goto('/faqs');
  await expect(page.getByText(copy,{exact:true}).filter({visible:true})).toBeVisible();
  await expect(page.locator(".managed-copy ul a")).toHaveAttribute("rel","noopener noreferrer nofollow ugc");
  await page.getByText('Where can I find announcements?',{exact:true}).filter({visible:true}).click();
  await expect(page.getByText('Explore the latest releases.',{exact:true}).filter({visible:true})).toBeVisible();
  await page.goto('/admin/settings');
  await page.getByRole('textbox',{name:'Maintenance banner',exact:true}).fill('Planned maintenance '+copy);
  await page.getByRole('button',{name:'Publish settings'}).click();
  await expect(page.getByRole('status')).toContainText('Published revision');
  await page.goto('/');
  await expect(page.getByText('Planned maintenance '+copy,{exact:true}).filter({visible:true})).toBeVisible();
  await page.goto('/admin/settings');
  await page.getByRole('textbox',{name:'Maintenance banner',exact:true}).clear();
  await page.getByRole('button',{name:'Publish settings'}).click();
  await expect(page.getByRole('status')).toContainText('Published revision');
});

test('owner exports activity totals and checks consent and audit filters',async({page})=>{
  await page.goto('/admin/login');
  await page.getByLabel('Email',{exact:true}).fill(process.env.OWNER_TEST_EMAIL!);
  await page.getByLabel('Password',{exact:true}).fill(process.env.OWNER_TEST_PASSWORD!);
  await page.getByRole('button',{name:'Log in',exact:true}).click();
  await expect(page).toHaveURL('/admin');
  await page.goto('/admin/reports');
  await page.getByRole('combobox',{name:'Group by',exact:true}).selectOption('day');
  await page.getByRole('button',{name:'Update report'}).click();
  await expect(page.getByRole('status')).toHaveText('Report updated.');
  const [download]=await Promise.all([page.waitForEvent('download'),page.getByRole('button',{name:'Export CSV'}).click()]);
  expect(download.suggestedFilename()).toBe('publication-report.csv');
  await page.goto('/admin/subscribers');
  await page.getByRole('textbox',{name:'Operational reason',exact:true}).fill('Verify consent records for support');
  await page.getByRole('button',{name:'View subscribers'}).click();
  await expect(page.getByRole('status')).toHaveText('Access recorded.');
  await page.goto('/admin/audit');
  await page.getByRole('textbox',{name:'Action',exact:true}).fill('newsletter_viewed');
  await page.getByRole('button',{name:'Filter audit log'}).click();
  await expect(page.getByRole('heading',{name:'newsletter viewed'}).first()).toBeVisible();
  await expect(page.getByText('Verify consent records for support')).toHaveCount(0);
});

test("CMS media uploads, checks rights, protects drafts and publishes an illustrated FAQ",async({page},info)=>{
  test.setTimeout(150000);
  const width=info.project.name==="mobile"?360:1280;
  await page.setViewportSize({width,height:900});
  await page.goto("/admin/login");
  await page.getByLabel("Email",{exact:true}).fill(process.env.OWNER_TEST_EMAIL!);
  await page.getByLabel("Password",{exact:true}).fill(process.env.OWNER_TEST_PASSWORD!);
  await page.getByRole("button",{name:"Log in",exact:true}).click();
  await expect(page).toHaveURL("/admin");
  const alt="A navy colour swatch",second="An unused blue sample";
  const button=(name:string)=>page.getByRole("button",{name,exact:true});
  async function scan(){
    const results=await new AxeBuilder({page}).withTags(["wcag2a","wcag2aa","wcag21a","wcag21aa"]).analyze();
    expect(results.violations.map(v=>[v.id,v.nodes.map(n=>n.target)])).toEqual([]);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  }
  async function upload(text:string){
    await button("Upload image").click();
    const modal=page.getByRole("dialog",{name:"Upload image"});
    await modal.getByLabel("Image file").setInputFiles({name:"swatch.png",mimeType:"image/png",buffer:await sample()});
    await modal.getByLabel("Alternative text").fill(text);
    await modal.getByLabel("Caption (optional)").fill("Site colour palette");
    await modal.getByLabel("Credit (optional)").fill("Design team");
    await modal.getByRole("button",{name:"Add to library"}).click();
    await expect(modal.locator("input[type=checkbox]:invalid")).toHaveCount(1);
    await modal.getByRole("checkbox").check();
    await scan();
    if(text===second)await page.screenshot({path:join(tmpdir(),"tpr-cms-upload-"+width+".png")});
    await modal.getByRole("button",{name:"Add to library"}).click();
    await expect(page.getByText("Image uploaded.",{exact:true})).toBeVisible();
  }
  await page.goto("/admin/media");
  await upload("Swatch");
  await button("Edit details").click();
  await page.getByRole("dialog",{name:"Edit image details"}).getByLabel("Alternative text").fill(alt);
  await button("Save details").click();
  await expect(page.getByText("Image details saved.",{exact:true})).toBeVisible();
  const card=page.locator(".cms-cards li").filter({hasText:alt,visible:true});
  const thumb=await card.getByRole("img",{name:alt}).getAttribute("src");
  const url=thumb!.replace("/admin/","/public/").replace("/thumb","/hero");
  await page.getByRole("searchbox",{name:"Search images"}).fill("not found");
  await expect(page.getByText("No matching images")).toBeVisible();
  await button("Clear filters").click();
  await expect.poll(()=>card.locator("img").evaluate((img:HTMLImageElement)=>img.naturalWidth)).toBeGreaterThan(0);
  await scan();
  await page.evaluate(()=>window.scrollTo({top:0,behavior:"instant"}));
  await expect(page.locator(".skip-link").filter({visible:true}).first()).not.toBeInViewport();
  await page.screenshot({path:join(tmpdir(),"tpr-cms-media-"+width+".png"),fullPage:true});
  await page.goto("/admin/pages?page=faqs");
  await page.getByRole("textbox",{name:"Page content",exact:true}).fill("Answers from our design team.");
  await button("Add FAQ category").click();
  await page.getByRole("textbox",{name:"Category name",exact:true}).fill("Design");
  const question="What is the main colour?";
  await page.getByRole("textbox",{name:"Question",exact:true}).fill(question);
  const answer=page.getByRole("textbox",{name:"Answer",exact:true});
  await answer.fill("We use navy.");
  await answer.press("Control+End");
  await page.locator(".rich-editor").filter({has:answer}).getByRole("button",{name:"Image library"}).click();
  const picker=page.getByRole("dialog",{name:"Choose a page image"});
  await expect(picker).toBeVisible();
  await picker.getByRole("button",{name:"Upload image"}).click();
  const nested=page.getByRole("dialog",{name:"Upload image"});
  await nested.getByLabel("Alternative text").press("Escape");
  await expect(nested).toHaveCount(0);
  await expect(picker).toBeVisible();
  await expect(picker.getByRole("button",{name:"Upload image"})).toBeFocused();
  await upload(second);
  await picker.getByRole("searchbox").fill("navy");
  await scan();
  await page.screenshot({path:join(tmpdir(),"tpr-cms-picker-"+width+".png")});
  await picker.getByRole("button",{name:"Insert image"}).click();
  await expect(answer.getByRole("img",{name:alt})).toBeVisible();
  await button("Save draft").click();
  await expect(page.getByRole("status")).toContainText("Draft saved");
  expect((await page.request.get(url)).status()).toBe(404);
  await page.reload();
  await button("Preview").click();
  const preview=page.getByRole("dialog",{name:"Preview"});
  await preview.getByText(question).click();
  await expect(preview.getByRole("img",{name:alt})).toHaveAttribute("src",/\/api\/admin\/media\//);
  await expect(preview.locator("figcaption")).toContainText("Site colour palette · Design team");
  await page.keyboard.press("Escape");
  await button("Publish page").click();
  await expect(page.getByRole("status")).toContainText("Published revision");
  await page.goto("/faqs");
  await page.getByText(question,{exact:true}).filter({visible:true}).click();
  const image=page.getByRole("img",{name:alt});
  // Next.js may normalise one of the image URLs during hydration.
  await expect(image).toHaveJSProperty("src",new URL(url,page.url()).href);
  await image.scrollIntoViewIfNeeded();
  await expect.poll(()=>image.evaluate((img:HTMLImageElement)=>img.naturalWidth)).toBeGreaterThan(0);
  await expect(page.locator(".managed-copy figcaption").filter({visible:true})).toHaveText("Site colour palette · Design team");
  await page.locator(".managed-copy").filter({visible:true}).screenshot({path:join(tmpdir(),"tpr-cms-public-"+width+".png")});
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  await page.goto("/admin/media");
  await expect(card.getByRole("link",{name:"View FAQs"})).toBeVisible();
  await expect(card.getByRole("button",{name:"Delete"})).toHaveCount(0);
  await page.getByRole("combobox",{name:"Visibility"}).selectOption("unused");
  await button("Delete").click();
  const confirm=page.getByRole("dialog",{name:"Delete unused image"});
  await confirm.getByRole("textbox").fill("DELETE");
  await confirm.getByRole("button",{name:"Confirm",exact:true}).click();
  await expect(page.getByText("Image deleted.",{exact:true})).toBeVisible();
  await expect(page.getByText(second)).toHaveCount(0);
  await page.goto("/admin/pages?page=faqs");
  await button("Restore original site copy").click();
  const restore=page.getByRole("dialog",{name:"Restore original site copy"});
  await expect(restore.getByRole("button",{name:"Confirm",exact:true})).toBeDisabled();
  await restore.getByRole("textbox").fill("RESTORE");
  await restore.getByRole("button",{name:"Confirm",exact:true}).click();
  await expect(page.getByRole("status")).toContainText("Original site copy restored.");
  await expect(button("Restore original site copy")).toHaveCount(0);
  await expect(page.getByRole("textbox",{name:"Page content",exact:true})).toHaveText("");
  await page.getByText("Published revision history",{exact:true}).filter({visible:true}).click();
  await page.getByText("View saved copy",{exact:true}).filter({visible:true}).click();
  await page.getByText(question,{exact:true}).filter({visible:true}).click();
  await expect(page.getByRole("img",{name:alt})).toBeVisible();
  await page.goto("/faqs");
  await expect(page.getByText("Do I need an account to read?",{exact:true}).filter({visible:true})).toBeVisible();
  expect((await page.request.get(url)).status()).toBe(404);
  for(const key of ["how-it-works","why-us","guidelines","terms","privacy","pricing"]){
    await page.goto("/admin/pages?page="+key);
    const body=page.getByRole("textbox",{name:"Page content",exact:true});
    await body.fill("Page image preview on "+key+".");
    await body.press("Control+End");
    await button("Image library").click();
    await picker.getByRole("button",{name:"Insert image"}).click();
    await button("Preview").click();
    await expect(preview.getByRole("img",{name:alt})).toHaveAttribute("src",/\/api\/admin\/media\//);
    await page.keyboard.press("Escape");
    if(["terms","privacy","pricing"].includes(key))await expect(button("Publish page")).toBeDisabled();
  }
  await page.goto("/admin/guidelines");
  await expect(button("Image library")).toBeVisible();
});
