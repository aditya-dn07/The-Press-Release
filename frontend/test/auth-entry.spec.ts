import {test,expect} from '@playwright/test';
import {randomBytes,randomUUID} from 'node:crypto';
import {readdirSync,readFileSync,statSync,mkdirSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {createRequire} from 'node:module';
import AxeBuilder from '@axe-core/playwright';
const requireLocal=createRequire(join(process.cwd(),'package.json'));
const {Client}=requireLocal('../backend/node_modules/pg') as {Client:new(options:{connectionString:string})=>{connect():Promise<void>;query(sql:string,args?:unknown[]):Promise<unknown>;end():Promise<void>}};
const {URI}=requireLocal('../backend/node_modules/otpauth') as {URI:{parse(value:string):{generate():string}}};
const directory=join(tmpdir(),'tpr-auth-entry-20261216');mkdirSync(directory,{recursive:true});
function mail(email:string){return readdirSync(process.env.READER_TEST_OUTBOX!).map(name=>{const path=join(process.env.READER_TEST_OUTBOX!,name);return {message:JSON.parse(readFileSync(path,'utf8')),time:statSync(path).mtimeMs};}).filter(row=>row.message.to===email&&row.message.purpose==='verify_email').sort((a,b)=>b.time-a.time);}
test.beforeEach(async({context,baseURL})=>{const origin=new URL(baseURL!).origin;await context.route('**/*',route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());});

test('reader, publisher and admin entry screens are accessible and responsive',async({page},info)=>{
  test.setTimeout(90000);
  for(const width of info.project.name==='desktop'?[768,1280]:[390]){
    await page.setViewportSize({width,height:900});
    for(const path of ['/login','/publisher/login','/register','/admin/login']){
      expect((await page.goto(path))?.status()).toBe(200);
      await page.evaluate(()=>document.fonts.ready);
      await expect(page.getByRole('heading',{level:1})).toHaveCount(1);
      if(path==='/publisher/login'){
        await expect(page.getByRole('heading',{level:1})).toHaveText('Publisher sign in');
        await expect(page.getByRole('link',{name:'Reader sign in'})).toHaveAttribute('href','/login');
      }else{
        await expect(page.locator(path==='/admin/login'?'.staff-access-page':'.public-auth-card')).toHaveCount(1);
      }
      if(path==='/login'){
        await expect(page.getByRole('heading',{level:1})).toHaveText('Reader sign in');
        await expect(page.getByRole('link',{name:'Publisher sign in'})).toHaveAttribute('href','/publisher/login');
      }
      expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
      const password=page.getByLabel('Password',{exact:true}),sample='Visibility check 2026';
      await password.fill(sample);
      const reveal=page.getByRole('button',{name:'Show password',exact:true});
      await expect(reveal).toHaveAttribute('type','button');await expect(password).toHaveAttribute('type','password');
      await reveal.click();await expect(password).toHaveAttribute('type','text');await expect(password).toHaveValue(sample);
      const hide=page.getByRole('button',{name:'Hide password',exact:true});
      expect(await hide.evaluate(element=>element.getBoundingClientRect().width)).toBe(42);
      await hide.press('Space');await expect(password).toHaveAttribute('type','password');await expect(password).toHaveValue(sample);
      await password.fill('');await password.blur();await page.mouse.move(0,0);
      expect((await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze()).violations.map(value=>({id:value.id,nodes:value.nodes.map(node=>node.target)}))).toEqual([]);
      await page.screenshot({path:join(directory,path.slice(1).replaceAll('/','-')+'-'+width+'.png'),fullPage:true});
    }
  }
  await page.goto('/reader/login');await expect(page).toHaveURL('/login');
  await page.goto('/admin');await expect(page).toHaveURL(/\/admin\/login\?returnTo=/);
});

test('registration resend, reader login, staff-only entry, MFA and admin logout work end to end',async({page,baseURL})=>{
  test.setTimeout(120000);
  const email=randomUUID()+'@example.invalid',password=randomBytes(24).toString('base64url'),origin=new URL(baseURL!).origin;
  await page.goto('/register');await page.getByLabel('Display name',{exact:true}).fill('Authentication fixture');
  await page.getByLabel('Email',{exact:true}).fill(email);await page.getByLabel('Password',{exact:true}).fill(password);
  await page.getByRole('button',{name:'Register',exact:true}).click();
  await expect(page.getByRole('main').getByRole('status')).toContainText('verification link');
  await expect(page.getByLabel('Password',{exact:true})).toHaveValue('');
  const initial=mail(email)[0].message;
  await page.getByRole('button',{name:'Resend verification email',exact:true}).click();
  await expect(page.getByRole('main').getByRole('status')).toContainText('new verification link');
  expect((await page.request.post('/api/auth/verify-email',{headers:{Origin:origin},data:{token:new URL(initial.url).hash.slice(1)}})).status()).toBe(400);
  await page.goto(mail(email)[0].message.url);await page.getByRole('button',{name:'Verify email',exact:true}).click();
  await expect(page.getByRole('main').getByRole('status')).toContainText('Email verified');
  await page.goto('/admin/login');await page.getByLabel('Email',{exact:true}).fill(email);await page.getByLabel('Password',{exact:true}).fill(password);
  await page.getByRole('button',{name:'Log in',exact:true}).click();await expect(page.getByRole('main').getByRole('status')).toContainText('Unable to sign in');
  await page.goto('/login');await page.getByLabel('Email',{exact:true}).fill(email);await page.getByLabel('Password',{exact:true}).fill(password);
  await page.getByRole('button',{name:'Log in',exact:true}).click();await expect(page).toHaveURL('/reader');
  await expect(page.getByRole('navigation',{name:'Reader account'}).getByRole('link',{name:'Dashboard'})).toHaveAttribute('aria-current','page');
  await expect(page.getByText('0 saved · 0 followed')).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  await page.screenshot({path:join(directory,'reader-dashboard-'+page.viewportSize()?.width+'.png'),fullPage:true});
  const readerMenu=page.getByRole('button',{name:'Open menu',exact:true});if(await readerMenu.isVisible())await readerMenu.click();
  await page.getByRole('button',{name:'Log out',exact:true}).click();await expect(page).toHaveURL('/');
  expect((await page.request.get('/api/me')).status()).toBe(401);
  await page.goto('/reader');await expect(page).toHaveURL(/\/login\?returnTo=\/reader/);
  const url=new URL(process.env.CLIENT_TEST_DATABASE_URL!);if(url.hostname!=='127.0.0.1'||url.port!=='55432'||!/^\/test_public_[a-f0-9]{32}$/.test(url.pathname))throw Error('Disposable database required');
  const db=new Client({connectionString:url.href});await db.connect();
  try{await db.query('INSERT INTO staff_assignment ("userId",role) SELECT id,$1 FROM auth_user WHERE email=$2',['administrator',email]);}finally{await db.end();}
  await page.goto('/admin/login?returnTo=https%3A%2F%2Funtrusted.example.invalid');await page.getByLabel('Email',{exact:true}).fill(email);await page.getByLabel('Password',{exact:true}).fill(password);
  await page.getByRole('button',{name:'Log in',exact:true}).click();await expect(page).toHaveURL(/\/staff\/mfa\?returnTo=%2Fadmin$/);
  await page.getByRole('button',{name:'Set up authenticator',exact:true}).click();
  const setup=await page.getByRole('textbox',{name:'Authenticator setup URI',exact:true}).inputValue();
  await page.getByLabel('Verification code',{exact:true}).fill(URI.parse(setup).generate());
  const confirmation=page.waitForResponse(response=>response.url().endsWith('/api/auth/mfa/enrol/confirm'));
  await page.getByRole('button',{name:'Confirm enrolment',exact:true}).click();
  const response=await confirmation;expect(response.ok()).toBe(true);const codes=(await response.json()).backupCodes;
  await page.getByRole('button',{name:'I have saved these codes',exact:true}).click();await page.getByLabel('Use a backup code',{exact:true}).check();
  await page.getByLabel('Verification code',{exact:true}).fill(codes[0]);await page.getByRole('button',{name:'Verify MFA',exact:true}).click();
  await expect(page).toHaveURL('/admin');await expect(page.getByRole('heading',{name:'Dashboard',exact:true})).toBeVisible();
  await page.getByRole('button',{name:'Log out',exact:true}).click();await expect(page).toHaveURL('/admin/login');
  expect((await page.request.get('/api/me')).status()).toBe(401);
});

test('registration outage and rate limits keep useful messages and entered data',async({page})=>{
  await page.route('**/api/auth/register',route=>route.fulfill({status:503,contentType:'application/json',body:JSON.stringify({code:'service_unavailable'})}));
  await page.goto('/register');await page.getByLabel('Display name',{exact:true}).fill('Outage fixture');
  const email=randomUUID()+'@example.invalid';await page.getByLabel('Email',{exact:true}).fill(email);await page.getByLabel('Password',{exact:true}).fill(randomBytes(24).toString('base64url'));
  await page.getByRole('button',{name:'Register',exact:true}).click();await expect(page.getByRole('main').getByRole('status')).toContainText('temporarily unavailable');
  await expect(page.getByLabel('Email',{exact:true})).toHaveValue(email);await expect(page.getByRole('button',{name:'Register',exact:true})).toBeEnabled();
  await page.route('**/api/auth/login',route=>route.fulfill({status:429,contentType:'application/json',body:'{}'}));
  await page.goto('/login');await page.getByLabel('Email',{exact:true}).fill(email);await page.getByLabel('Password',{exact:true}).fill('test-input');await page.getByRole('button',{name:'Log in',exact:true}).click();
  await expect(page.getByRole('main').getByRole('status')).toContainText('Too many attempts');
});

test('admin sign-in separates credential, service, connection and session errors',async({page})=>{
  let result:number|'offline'=500;
  await page.route('**/api/auth/staff-login',route=>result==='offline'?route.abort('failed'):route.fulfill({status:result,contentType:'application/json',body:'{}'}));
  await page.route('**/api/me',route=>route.fulfill({status:401,contentType:'application/json',body:'{}'}));
  await page.goto('/admin/login');await page.getByLabel('Email',{exact:true}).fill('owner@example.invalid');await page.getByLabel('Password',{exact:true}).fill('Visibility check 2026');
  const message=page.getByRole('main').getByRole('status'),submit=page.getByRole('button',{name:'Log in',exact:true});
  await submit.click();await expect(message).toContainText('Sign-in services are temporarily unavailable');
  await page.getByRole('button',{name:'Show password',exact:true}).click();
  result=401;await submit.click();await expect(message).toContainText('Check your staff email and password');
  await expect(page.getByLabel('Password',{exact:true})).toHaveAttribute('type','password');
  await expect(page.getByLabel('Password',{exact:true})).toHaveValue('Visibility check 2026');
  await expect(page.getByRole('link',{name:'Reader sign in',exact:true})).toHaveAttribute('href','/login');
  result='offline';await submit.click();await expect(message).toContainText('Unable to connect');
  result=200;await submit.click();await expect(message).toContainText('Your sign-in was accepted, but we could not confirm your session');
  await expect(page).toHaveURL('/admin/login');await expect(submit).toBeEnabled();
});
