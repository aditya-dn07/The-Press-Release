import {test,expect,type Page,type Locator} from '@playwright/test';
import {createRequire} from 'node:module';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {mkdirSync,readFileSync} from 'node:fs';
import AxeBuilder from '@axe-core/playwright';
import {actor,mutate,decide} from './media-support';
const localRequire=createRequire(join(process.cwd(),'package.json'));
const {Client}=localRequire('../backend/node_modules/pg') as {Client:new(options:{connectionString:string})=>{connect():Promise<void>;query(sql:string,values?:unknown[]):Promise<{rows:Record<string,string>[]}>;end():Promise<void>}};
const {URI}=localRequire('../backend/node_modules/otpauth') as {URI:{parse(uri:string):{generate():string}}};
function database(){const url=new URL(process.env.CLIENT_TEST_DATABASE_URL??'');if(url.hostname!=='127.0.0.1'||url.port!=='55432'||!/^\/test_public_[0-9a-f]{32}$/.test(url.pathname))throw Error('Disposable browser fixture required');return new Client({connectionString:url.href});}
const auditDir=join(tmpdir(),'tpr-ui-audit-2026-12-12');mkdirSync(auditDir,{recursive:true});
async function buttonContrast(button:Locator){
  return button.evaluate(el=>{
    const rgba=(value:string)=>value.match(/[\d.]+/g)!.map(Number);
    const blend=(front:number[],back:number[])=>front.slice(0,3).map((v,i)=>v*(front[3]??1)+back[i]*(1-(front[3]??1)));
    const chain:Element[]=[];for(let node:Element|null=el;node;node=node.parentElement)chain.unshift(node);
    let background=[255,255,255];for(const node of chain)background=blend(rgba(getComputedStyle(node).backgroundColor),background);
    const style=getComputedStyle(el),foreground=blend(rgba(style.color),background);
    const luminance=(rgb:number[])=>rgb.map(v=>{const n=v/255;return n<=.04045?n/12.92:((n+.055)/1.055)**2.4;}).reduce((n,v,i)=>n+v*[.2126,.7152,.0722][i],0);
    return (Math.max(luminance(foreground),luminance(background))+.05)/(Math.min(luminance(foreground),luminance(background))+.05);
  });
}
async function adminButtonStates(page:Page){
  const checked=new Set<string>();
  for(const button of await page.locator('.admin-main button').all()){
    if(!await button.isVisible())continue;
    const style=await button.evaluate(el=>{const s=getComputedStyle(el);return {type:el.getAttribute('type'),classes:el.className,background:s.backgroundColor,colour:s.color,disabled:(el as HTMLButtonElement).disabled};});
    const key=JSON.stringify(style);if(checked.has(key))continue;checked.add(key);
    const label=(await button.innerText()).trim()||await button.getAttribute('aria-label')||'Button';
    expect(await buttonContrast(button),label+' default contrast').toBeGreaterThanOrEqual(4.5);
    await button.hover();
    await expect.poll(()=>buttonContrast(button),label+' hover contrast').toBeGreaterThanOrEqual(4.5);
    if(!style.disabled){
      await page.mouse.move(0,0);await button.focus();
      await expect.poll(()=>buttonContrast(button),label+' keyboard-focus contrast').toBeGreaterThanOrEqual(4.5);
      await button.evaluate(el=>(el as HTMLElement).blur());
      try{
        await button.evaluate(el=>{(el as HTMLButtonElement).disabled=true;});await button.hover();
        await expect(button,label+' disabled controls keep readable labels').toHaveCSS('opacity','1');
        expect(await buttonContrast(button),label+' disabled hover contrast').toBeGreaterThanOrEqual(4.5);
      }finally{await button.evaluate(el=>{(el as HTMLButtonElement).disabled=false;});}
    }else await expect(button).toHaveCSS('opacity','1');
  }
  await page.mouse.move(0,0);
}
async function ui(page:Page,path:string|null,label:string,width:number){
  await page.setViewportSize({width,height:900});
  if(path){const res=await page.goto(path);expect(res?.status(),path).toBe(200);}
  // Next can stream the redirect after returning HTTP 200. Check the canonical
  // slug and retained subpage before examining the final document.
  const legacy=path?.match(/^\/(admin|publisher)\/releases\/([a-f0-9-]{36})(\/.*)?$/);
  if(legacy){
    await page.waitForURL(url=>url.pathname!==path&&url.pathname.startsWith('/'+legacy[1]+'/releases/')&&
      url.pathname.split('/').slice(4).join('/')===(legacy[3]??'').slice(1),{timeout:10000});
  }
  await page.evaluate(async()=>{await document.fonts.ready;});
  await expect(page.getByRole('main')).toHaveCount(1);await expect(page.getByRole('heading',{level:1})).toHaveCount(1);
  await expect(page.getByText('Loading…',{exact:true})).toHaveCount(0);
  await expect(page.getByText('Loading panel…',{exact:true})).toHaveCount(0);
  await expect(page.getByText('Loading queue…',{exact:true})).toHaveCount(0);
  await expect(page.getByText('Loading report…',{exact:true})).toHaveCount(0);
  if(path?.startsWith('/admin')){
    const typography=await page.evaluate(()=>{
      const body=getComputedStyle(document.body).fontFamily,heading=getComputedStyle(document.querySelector('h1')!).fontFamily;
      return {body,heading,headingWeight:getComputedStyle(document.querySelector('h1')!).fontWeight,headings:Array.from(document.querySelectorAll('.admin-main h2,.admin-main h3')).map(el=>getComputedStyle(el).fontFamily),headingWeights:Array.from(document.querySelectorAll('.admin-main h2,.admin-main h3')).map(el=>getComputedStyle(el).fontWeight),controls:Array.from(document.querySelectorAll('.admin-main input,.admin-main select,.admin-main textarea,.admin-main button')).map(el=>getComputedStyle(el).fontFamily)};
    });
    expect(typography.headings.every(font=>font===typography.heading),'All admin headings match the homepage font').toBe(true);
    expect(typography.headingWeights.every(weight=>weight===typography.headingWeight),'All admin headings match the homepage heading weight').toBe(true);
    expect(typography.controls.every(font=>font===typography.body),'All admin form controls match the public body font').toBe(true);
    // Audit the expanded forms and disclosures, not just the collapsed initial page.
    if(path==='/admin/taxonomy'){
      const summaries = page.getByRole('main').locator('.admin-category-list > details > summary:visible');
      for(const summary of await summaries.all()) await summary.click();
    }
    if(path==='/admin/audit'&&await page.locator('.admin-audit-list summary').count())await page.locator('.admin-audit-list summary').first().click();
    if(path==='/admin/organisations'&&await page.locator('.admin-record summary').count())await page.locator('.admin-record summary').first().click();
    if(path==='/admin/organisations'&&await page.locator('.admin-org-management>summary').count())await page.locator('.admin-org-management>summary').first().click();
    await adminButtonStates(page);
  }
  expect(await page.locator('body').innerText()).not.toMatch(/\p{Emoji_Presentation}|\p{Extended_Pictographic}\uFE0F/gu);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),path+' overflow at '+width).toBe(true);
  const results=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze();
  expect(results.violations.map(v=>({id:v.id,targets:v.nodes.map(n=>n.target)})),path+' accessibility at '+width).toEqual([]);
  await expect(page.locator('a[href="#"]')).toHaveCount(0);
  await page.screenshot({path:join(auditDir,label+'-'+width+'.png'),fullPage:true});
}
test.use({actionTimeout: 12000, navigationTimeout: 20000});
test.beforeEach(async({context,baseURL})=>{const origin=new URL(baseURL!).origin;await context.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());});
for(const viewport of [390,768,1280]) {
test('every public and authentication page is usable at '+viewport+' pixels',async({page},info)=>{
  test.setTimeout(360000);
  const paths=['/','/article','/press-releases','/featured','/industries','/industries/technology','/locations','/locations/auckland','/locations/city-auckland-auckland','/newsroom/demo-field-studio','/press-releases/demo-bulletin-36','/how-it-works','/why-us','/pricing','/faqs','/contact','/terms','/privacy','/editorial-guidelines','/login','/register','/forgot-password','/reset-password','/verify-email','/staff-invite'];
  const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
  for(const path of paths)await ui(page,path,info.project.name+'-public-'+(path==='/'?'home':path.slice(1).replaceAll('/','-')),viewport);
  expect((await page.goto('/this-page-does-not-exist'))?.status()).toBe(404);await ui(page,null,info.project.name+'-not-found',viewport);expect(errors).toEqual([]);
});
test('every Reader and client page and editor step at '+viewport+' pixels',async({page,baseURL},info)=>{
  test.setTimeout(360000);const origin=new URL(baseURL!).origin,a=await actor(page,origin);
  for(const path of ['/reader','/reader/saved','/reader/following','/reader/preferences','/reader/profile','/publisher/start'])await ui(page,path,info.project.name+'-'+path.slice(1).replaceAll('/','-'),viewport);
  await mutate(page,a.headers,'client/start',{name:'UI audit organisation',acceptTerms:true});
  await mutate(page,a.headers,'client/verification',{statement:'Authorised local UI audit owner.',website:null});
  const company=await(await page.request.get('/api/client/context')).json();await decide(company.slug);
  const db=database();await db.connect();try{const org=(await db.query('SELECT id FROM organisation WHERE \"createdBy\"=(SELECT id FROM auth_user WHERE email=$1)',[a.email])).rows[0];await ui(page,'/organisations/'+org.id+'/invitations/accept',info.project.name+'-contributor-invitation',viewport);}finally{await db.end();}
  const contact=await mutate(page,a.headers,'client/contacts',{name:'Local press contact',role:'Media',email:'press@example.invalid'}),options=await(await page.request.get('/api/client/releases/options')).json();
  let r=await mutate(page,a.headers,'client/releases',{});r=await mutate(page,a.headers,'client/releases/'+r.id,{revision:r.revision,title:'Local UI audit release',body:Array(65).fill('local').join(' '),industries:[options.industries[0].id],region:options.regions[0].id,contactId:contact.id},'PATCH');
  for(const path of ['/publisher','/publisher/releases','/publisher/contacts','/publisher/notifications','/publisher/organisation','/publisher/organisation/verification','/publisher/team','/publisher/newsroom','/publisher/releases/new','/publisher/releases/'+r.id,'/publisher/releases/'+r.id+'/edit','/publisher/releases/'+r.id+'/preview','/publisher/releases/'+r.id+'/report'])await ui(page,path,info.project.name+'-'+path.slice(1).replace(r.id,'release').replaceAll('/','-'),viewport);
  await page.goto('/publisher/releases/'+r.id+'/edit');
  for(const step of ['1. Basics','2. Story','3. Media','4. Classification','5. Distribution','6. SEO and sharing','7. Preview and submit']){
    await page.getByRole('navigation',{name:'Editor steps'}).getByRole('button',{name:step,exact:true}).click();
    await ui(page,null,info.project.name+'-editor-step-'+step[0],viewport);
  }
  const share=await mutate(page,a.headers,'client/releases/'+r.id+'/shares',{hours:24});
  await ui(page,'/preview/'+share.token,info.project.name+'-anonymous-preview',viewport);
});
test('staff MFA review changes resubmission publication withdrawal and staff pages at '+viewport+' pixels',async({page,browser,baseURL},info)=>{
  test.setTimeout(540000);const origin=new URL(baseURL!).origin;
  const staffActor=await actor(page,origin),db=database();await db.connect();
  try{const row=(await db.query('SELECT id FROM auth_user WHERE email=$1',[staffActor.email])).rows[0];await db.query(`INSERT INTO staff_assignment("userId",role) VALUES($1,'administrator')`,[row.id]);}finally{await db.end();}
  await page.goto('/admin');await expect(page).toHaveURL(/\/staff\/mfa/);
  await ui(page,'/staff/mfa',info.project.name+'-staff-security',viewport);
  await page.getByRole('button',{name:'Set up authenticator'}).click();const uri=await page.getByRole('main').getByLabel('Authenticator setup URI').inputValue();
  await page.getByRole('main').getByLabel('Verification code').fill(URI.parse(uri).generate());await page.getByRole('button',{name:'Confirm enrolment'}).click();
  const backup=await page.locator('.notice code').first().textContent();await page.getByRole('main').getByLabel('Use a backup code').check();await page.getByRole('main').getByLabel('Verification code').fill(backup!);await page.getByRole('button',{name:'Verify MFA',exact:true}).click();await expect(page).toHaveURL('/admin');
  const clientContext=await browser.newContext({baseURL});await clientContext.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());const client=await clientContext.newPage();
  try{
    const owner=await actor(client,origin);
    await mutate(client,owner.headers,'client/start',{name:'Editorial journey company',acceptTerms:true});
    await mutate(client,owner.headers,'client/verification',{statement:'Authority confirmed by the local owner.',website:null});
    await page.goto('/admin/organisations');const card=page.getByRole('article').filter({has:page.getByRole('heading',{name:'Editorial journey company',exact:true})});await card.getByText('Manage verification and newsroom',{exact:true}).click();await card.getByLabel('Evidence and decision reason').fill('Company ownership verified in this local journey.');await card.getByRole('button',{name:'Record verification decision'}).click();await expect(card.getByText('verified',{exact:true}).first()).toBeVisible();
    const contact=await mutate(client,owner.headers,'client/contacts',{name:'Local press contact',role:'Media',email:'press@example.invalid'}),options=await(await client.request.get('/api/client/releases/options')).json();
    let release=await mutate(client,owner.headers,'client/releases',{});release=await mutate(client,owner.headers,'client/releases/'+release.id,{revision:release.revision,title:'Editorial browser journey',body:Array(65).fill('local').join(' '),industries:[options.industries[0].id],region:options.regions[0].id,contactId:contact.id},'PATCH');
    release=await(await client.request.get('/api/client/releases/'+release.id)).json();await mutate(client,owner.headers,'client/releases/'+release.id+'/submit',{revision:release.revision,declarations:[true,true,true,true]});
    for(const path of ['/admin','/admin/review','/admin/security','/admin/organisations','/admin/taxonomy','/admin/guidelines','/admin/readers','/admin/staff','/admin/audit','/admin/releases/'+release.id])await ui(page,path,info.project.name+'-'+path.slice(1).replace(release.id,'release').replaceAll('/','-'),viewport);
    await page.goto('/admin/releases/'+release.id);const staff=(await(await page.request.get('/api/admin/context')).json()).userId;
    await page.getByRole('main').getByText('Submitted details and contact',{exact:true}).click();await expect(page.getByRole('main').getByText(options.industries[0].name,{exact:true})).toBeVisible();
    await page.getByRole('main').getByLabel('Assigned reviewer').selectOption(staff);await page.getByRole('button',{name:'Start review',exact:true}).click();await expect(page.getByRole('main').getByLabel('Review outcome')).toBeVisible();await ui(page,null,info.project.name+'-review-in-progress',viewport);
    await page.getByRole('main').getByLabel('Review comment or reason').fill('Please clarify the release summary before approval.');await page.getByRole('button',{name:'Record review decision'}).click();await expect(page.getByRole('main').getByText('Changes Requested',{exact:true})).toBeVisible();await ui(page,null,info.project.name+'-review-changes',viewport);
    await ui(client,'/publisher/releases/'+release.id+'/versions/1',info.project.name+'-submitted-version',viewport);
    await client.goto('/publisher/releases/'+release.id);await expect(client.getByRole('main').getByText('Please clarify the release summary before approval.',{exact:true})).toBeVisible();await client.getByRole('main').getByLabel('Response to editorial feedback').fill('The summary now describes the local research accurately.');await client.getByRole('button',{name:'Send review response'}).click();
    await expect(client.getByText('Response recorded with the submitted version. Reload to view it.')).toBeVisible();
    release=await(await client.request.get('/api/client/releases/'+release.id)).json();release=await mutate(client,owner.headers,'client/releases/'+release.id,{revision:release.revision,summary:'Clarified local research findings.'},'PATCH');await mutate(client,owner.headers,'client/releases/'+release.id+'/resubmit',{revision:release.revision,declarations:[true,true,true,true]});
    await page.reload();await expect(page.getByRole('main').getByText('Resubmitted',{exact:true})).toBeVisible();
    await page.getByRole('main').getByLabel('Assigned reviewer').selectOption(staff);
    await page.getByRole('button',{name:'Start review'}).click({timeout:10000});await expect(page.getByRole('main').getByLabel('Review outcome')).toBeVisible();
    const revisions=await(await page.request.get('/api/admin/releases/'+release.id)).json();const historical=revisions.versions.find((v:{number:number})=>v.number===1);await page.goto('/admin/releases/'+release.id+'?version='+historical.id);await expect(page.getByRole('main').getByRole('combobox',{name:'Submitted version'})).toHaveValue(String(historical.number));await expect(page.getByRole('main').getByText('Historical version. Review actions apply only while viewing the latest submission.',{exact:true})).toBeVisible();await expect(page.getByRole('button',{name:'Record review decision'})).toHaveCount(0);await page.getByRole('link',{name:'View latest submitted version'}).click();await expect(page.getByRole('main').getByLabel('Review outcome')).toBeVisible();await expect(page.getByRole('main').getByRole('combobox',{name:'Submitted version'})).toHaveValue(String(revisions.versions[0].number));
    await page.getByRole('main').getByText('Compare version 1 with version 2',{exact:true}).click();await ui(page,null,info.project.name+'-review-comparison',viewport);
    for(const label of ['Factual and newsworthy content checked','Rights, attribution and media checked','Links and safety checked','Classification and organisation checked'])await page.getByRole('main').getByLabel(label).check();
    await page.getByRole('main').getByLabel('Approval note for publisher (optional)').fill('All required checks passed for this exact version.');page.once('dialog',d=>void d.accept());await page.getByRole('button',{name:'Approve article'}).click();await expect(page.getByRole('button',{name:'Publish now',exact:true})).toBeVisible();await ui(page,null,info.project.name+'-review-approved',viewport);
    page.once('dialog',d=>void d.accept());await page.getByRole('button',{name:'Publish now',exact:true}).click();await expect(page.getByRole('main').getByText('Published',{exact:true})).toBeVisible();await ui(page,null,info.project.name+'-review-published',viewport);
    expect((await client.request.get('/press-releases/'+release.slug)).status()).toBe(200);
    for(const url of ['/feed.xml','/sitemap.xml'])expect(await (await client.request.get(url)).text()).toContain('/press-releases/'+release.slug);
    await client.goto('/publisher/releases/'+release.id+'/report');
    await expect(client).toHaveURL('/publisher/releases/'+release.slug+'/report',{timeout:15000});
    await expect(client.getByRole('button',{name:'Download CSV'})).toBeVisible({timeout:15000});
    await ui(client,null,info.project.name+'-published-report',viewport);
    const [download]=await Promise.all([client.waitForEvent('download'),client.getByRole('button',{name:'Download CSV'}).click()]);expect(download.suggestedFilename()).toBe('publication-report.csv');const csv=readFileSync((await download.path())!,'utf8');expect(csv).toContain('/press-releases/'+release.slug);expect(csv).toContain('Published');expect(csv.split('\r\n')).toHaveLength(2);
    await page.getByRole('main').getByLabel('Withdrawal reason').fill('The client requested withdrawal after publication.');page.once('dialog',d=>void d.accept());await page.getByRole('button',{name:'Withdraw release',exact:true}).click();await expect(page.getByRole('main').getByText('Withdrawn/Unpublished',{exact:true})).toBeVisible();
    await client.reload();await expect(client.getByRole('main').getByText('Withdrawn',{exact:true})).toBeVisible();
    expect((await client.request.get('/press-releases/'+release.slug)).status()).toBe(404);
    for(const url of ['/feed.xml','/sitemap.xml'])expect(await (await client.request.get(url)).text()).not.toContain('/press-releases/'+release.slug);
  }finally{await clientContext.close();}
});
}
