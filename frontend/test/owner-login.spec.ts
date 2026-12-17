import {test,expect} from '@playwright/test';
import {randomUUID} from 'node:crypto';
import {mkdirSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import AxeBuilder from '@axe-core/playwright';
const directory=join(tmpdir(),'tpr-owner-password-20261216');mkdirSync(directory,{recursive:true});
test.beforeEach(async({context,baseURL})=>{const origin=new URL(baseURL!).origin;await context.route('**/*',route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());});
test('environment owner signs in without codes, uses every admin tab and edits taxonomy, then logs out',async({page},info)=>{
  test.setTimeout(120000);
  const email=process.env.OWNER_TEST_EMAIL!,password=process.env.OWNER_TEST_PASSWORD!;
  expect(email.endsWith('@example.invalid')).toBe(true);expect(password.length).toBeGreaterThanOrEqual(12);
  await page.goto('/admin/login');await page.getByLabel('Email',{exact:true}).fill(email);await page.getByLabel('Password',{exact:true}).fill(password);
  await page.getByRole('button',{name:'Log in',exact:true}).click();await expect(page).toHaveURL('/admin');
  const me=await (await page.request.get('/api/me')).json();expect(me.session).toMatchObject({restricted:false,assuranceLevel:'password',mfaVerifiedAt:null,passwordOnlyAdmin:true});
  for(const width of info.project.name==='desktop'?[1280,768]:[390]){
    await page.setViewportSize({width,height:900});
    const paths=width===768?['/admin','/admin/security']:['/admin','/admin/review','/admin/organisations','/admin/taxonomy','/admin/guidelines','/admin/readers','/admin/staff','/admin/audit','/admin/security'];
    for(const path of paths){
      expect((await page.goto(path))?.status()).toBe(200);await expect(page.getByRole('main').getByRole('heading',{level:1})).toBeVisible();
      await expect(page.getByText('Loading…',{exact:true})).toHaveCount(0);await expect(page.getByText('Loading queue…',{exact:true})).toHaveCount(0);expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
      await expect(page.getByRole('button',{name:'Set up authenticator',exact:true})).toHaveCount(0);
      if(path==='/admin/security'){
        await expect(page.getByText('No email verification or authenticator code is required for this administrator account.')).toBeVisible();
        expect((await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze()).violations.map(row=>row.id)).toEqual([]);
      }
      if(path==='/admin'||path==='/admin/security')await page.screenshot({path:join(directory,path.slice(1).replaceAll('/','-')+'-'+width+'.png'),fullPage:true});
    }
  }
  await page.goto('/staff/mfa');await expect(page).toHaveURL('/admin');
  await page.goto('/admin/taxonomy');const slug='owner-'+randomUUID();
  await page.getByLabel('Category name',{exact:true}).fill('Owner password category');await page.getByLabel('Permanent slug',{exact:true}).fill(slug);
  await page.getByRole('button',{name:'Add category',exact:true}).click();const category=page.getByLabel('Name for '+slug,{exact:true});await expect(category).toHaveValue('Owner password category');
  await page.locator('details').filter({has:category}).locator('summary').click();await category.fill('Updated owner category');
  await page.locator('form').filter({has:category}).getByRole('button',{name:'Save category',exact:true}).click();await expect(page.getByRole('main').getByRole('status')).toContainText('server confirmed');
  await page.reload();await expect(page.getByLabel('Name for '+slug,{exact:true})).toHaveValue('Updated owner category');
  await page.getByRole('button',{name:'Log out',exact:true}).click();await expect(page).toHaveURL('/admin/login');expect((await page.request.get('/api/me')).status()).toBe(401);
});
