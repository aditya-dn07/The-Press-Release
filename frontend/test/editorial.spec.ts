import {test,expect,type Page} from '@playwright/test';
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
async function ui(page:Page,path:string|null,label:string,width:number){
  await page.setViewportSize({width,height:900});
  if(path){const res=await page.goto(path);expect(res?.status(),path).toBe(200);}
  await expect(page.getByRole('main')).toHaveCount(1);await expect(page.getByRole('heading',{level:1})).toHaveCount(1);
  await expect(page.getByText('Loading…',{exact:true})).toHaveCount(0);
  await expect(page.getByText('Loading panel…',{exact:true})).toHaveCount(0);
  await expect(page.getByText('Loading queue…',{exact:true})).toHaveCount(0);
  await expect(page.getByText('Loading report…',{exact:true})).toHaveCount(0);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),path+' overflow at '+width).toBe(true);
  const results=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze();
  expect(results.violations.map(v=>({id:v.id,targets:v.nodes.map(n=>n.target)})),path+' accessibility at '+width).toEqual([]);
  await expect(page.locator('a[href="#"]')).toHaveCount(0);
  await page.screenshot({path:join(auditDir,label+'-'+width+'.png'),fullPage:true});
}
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
  for(const path of ['/reader','/reader/saved','/reader/following','/reader/preferences','/reader/profile','/client/start'])await ui(page,path,info.project.name+'-'+path.slice(1).replaceAll('/','-'),viewport);
  await mutate(page,a.headers,'client/start',{name:'UI audit organisation',acceptTerms:true});
  await mutate(page,a.headers,'client/verification',{statement:'Authorised local UI audit owner.',website:null});
  const company=await(await page.request.get('/api/client/context')).json();await decide(company.slug);
  const db=database();await db.connect();try{const org=(await db.query('SELECT id FROM organisation WHERE \"createdBy\"=(SELECT id FROM auth_user WHERE email=$1)',[a.email])).rows[0];await ui(page,'/organisations/'+org.id+'/invitations/accept',info.project.name+'-contributor-invitation',viewport);}finally{await db.end();}
  const contact=await mutate(page,a.headers,'client/contacts',{name:'Local press contact',role:'Media',email:'press@example.invalid'}),options=await(await page.request.get('/api/client/releases/options')).json();
  let r=await mutate(page,a.headers,'client/releases',{});r=await mutate(page,a.headers,'client/releases/'+r.id,{revision:r.revision,title:'Local UI audit release',body:Array(65).fill('local').join(' '),industries:[options.industries[0].id],region:options.regions[0].id,contactId:contact.id},'PATCH');
  for(const path of ['/client','/client/releases','/client/contacts','/client/notifications','/client/organisation','/client/organisation/verification','/client/team','/client/newsroom','/client/releases/new','/client/releases/'+r.id,'/client/releases/'+r.id+'/edit','/client/releases/'+r.id+'/preview','/client/releases/'+r.id+'/report'])await ui(page,path,info.project.name+'-'+path.slice(1).replace(r.id,'release').replaceAll('/','-'),viewport);
  await page.goto('/client/releases/'+r.id+'/edit');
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
    await page.goto('/admin/organisations');const card=page.getByRole('article').filter({has:page.getByRole('heading',{name:'Editorial journey company',exact:true})});await card.getByLabel('Evidence and decision reason').fill('Company ownership verified in this local journey.');await card.getByRole('button',{name:'Record verification decision'}).click();await expect(card.getByText('verified',{exact:true}).first()).toBeVisible();
    const contact=await mutate(client,owner.headers,'client/contacts',{name:'Local press contact',role:'Media',email:'press@example.invalid'}),options=await(await client.request.get('/api/client/releases/options')).json();
    let release=await mutate(client,owner.headers,'client/releases',{});release=await mutate(client,owner.headers,'client/releases/'+release.id,{revision:release.revision,title:'Editorial browser journey',body:Array(65).fill('local').join(' '),industries:[options.industries[0].id],region:options.regions[0].id,contactId:contact.id},'PATCH');
    release=await(await client.request.get('/api/client/releases/'+release.id)).json();await mutate(client,owner.headers,'client/releases/'+release.id+'/submit',{revision:release.revision,declarations:[true,true,true,true]});
    for(const path of ['/admin','/admin/organisations','/admin/taxonomy','/admin/guidelines','/admin/readers','/admin/staff','/admin/audit','/admin/releases/'+release.id])await ui(page,path,info.project.name+'-'+path.slice(1).replace(release.id,'release').replaceAll('/','-'),viewport);
    await page.goto('/admin/releases/'+release.id);const staff=(await(await page.request.get('/api/admin/context')).json()).userId;
    await page.getByRole('main').getByText('Submitted details and contact',{exact:true}).click();await expect(page.getByRole('main').getByText(options.industries[0].name,{exact:true})).toBeVisible();
    await page.getByRole('main').getByLabel('Assigned reviewer').selectOption(staff);await page.getByRole('button',{name:'Start review',exact:true}).click();await expect(page.getByRole('main').getByLabel('Review outcome')).toBeVisible();await ui(page,null,info.project.name+'-review-in-progress',viewport);
    await page.getByRole('main').getByLabel('Review comment or reason').fill('Please clarify the release summary before approval.');await page.getByRole('button',{name:'Record review decision'}).click();await expect(page.getByRole('main').getByText('Changes Requested',{exact:true})).toBeVisible();await ui(page,null,info.project.name+'-review-changes',viewport);
    await ui(client,'/client/releases/'+release.id+'/versions/1',info.project.name+'-submitted-version',viewport);
    await client.goto('/client/releases/'+release.id);await expect(client.getByRole('main').getByText('Please clarify the release summary before approval.',{exact:true})).toBeVisible();await client.getByRole('main').getByLabel('Response to editorial feedback').fill('The summary now describes the local research accurately.');await client.getByRole('button',{name:'Send review response'}).click();
    release=await(await client.request.get('/api/client/releases/'+release.id)).json();release=await mutate(client,owner.headers,'client/releases/'+release.id,{revision:release.revision,summary:'Clarified local research findings.'},'PATCH');await mutate(client,owner.headers,'client/releases/'+release.id+'/resubmit',{revision:release.revision,declarations:[true,true,true,true]});
    await page.reload();await page.getByRole('main').getByLabel('Assigned reviewer').selectOption(staff);await page.getByRole('button',{name:'Update assignment'}).click();await expect(page.getByRole('main').getByLabel('Review outcome')).toBeVisible();
    const revisions=await(await page.request.get('/api/admin/releases/'+release.id)).json();const historical=revisions.versions.find((v:{number:number})=>v.number===1);await page.goto('/admin/releases/'+release.id+'?version='+historical.id);await expect(page.getByRole('main').getByLabel('Submitted version')).toHaveValue(historical.id);await expect(page.getByRole('main').getByText('Historical version. Review actions apply only while viewing the latest submission.',{exact:true})).toBeVisible();await expect(page.getByRole('button',{name:'Record review decision'})).toHaveCount(0);await page.getByRole('link',{name:'View latest submitted version'}).click();await expect(page.getByRole('main').getByLabel('Review outcome')).toBeVisible();await expect(page.getByRole('main').getByLabel('Submitted version')).toHaveValue(revisions.versions[0].id);
    await page.getByRole('main').getByText('Compare version 1 with version 2',{exact:true}).click();await ui(page,null,info.project.name+'-review-comparison',viewport);
    for(const label of ['Factual and newsworthy content checked','Rights, attribution and media checked','Links and safety checked','Classification and organisation checked'])await page.getByRole('main').getByLabel(label).check();
    await page.getByRole('main').getByLabel('Review outcome').selectOption('approve');await page.getByRole('main').getByLabel('Review comment or reason').fill('All required checks passed for this exact version.');page.once('dialog',d=>void d.accept());await page.getByRole('button',{name:'Record review decision'}).click();await expect(page.getByRole('button',{name:'Publish now',exact:true})).toBeVisible();await ui(page,null,info.project.name+'-review-approved',viewport);
    page.once('dialog',d=>void d.accept());await page.getByRole('button',{name:'Publish now',exact:true}).click();await expect(page.getByRole('main').getByText('Published',{exact:true})).toBeVisible();await ui(page,null,info.project.name+'-review-published',viewport);
    await client.goto('/client/releases/'+release.id+'/report');await expect(client.getByRole('button',{name:'Download CSV'})).toBeVisible();await ui(client,'/client/releases/'+release.id+'/report',info.project.name+'-published-report',viewport);
    const [download]=await Promise.all([client.waitForEvent('download'),client.getByRole('button',{name:'Download CSV'}).click()]);expect(download.suggestedFilename()).toBe('publication-report.csv');const csv=readFileSync((await download.path())!,'utf8');expect(csv).toContain('/press-releases/'+release.slug);expect(csv).toContain('Published');expect(csv.split('\r\n')).toHaveLength(2);
    await page.getByRole('main').getByLabel('Withdrawal reason').fill('The client requested withdrawal after publication.');page.once('dialog',d=>void d.accept());await page.getByRole('button',{name:'Withdraw release',exact:true}).click();await expect(page.getByRole('main').getByText('Withdrawn/Unpublished',{exact:true})).toBeVisible();
    await client.reload();await expect(client.getByRole('main').getByText('Withdrawn',{exact:true})).toBeVisible();
    expect((await client.request.get('/press-releases/'+release.slug)).status()).toBe(404);
  }finally{await clientContext.close();}
});
}
