import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {once} from 'node:events';
import {spawn} from 'node:child_process';
import {randomBytes} from 'node:crypto';
import {setTimeout as delay} from 'node:timers/promises';
import {chromium, expect} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import {tmpdir} from 'node:os';
import {join} from 'node:path';

// Local read-only UI checks with an isolated public API; no real database or mail.
let child, browser, published=false;
const design=process.argv.includes('--design');
const api=createServer((req,res)=>{
  const path=new URL(req.url,'http://localhost').pathname;
  let data=null, status=200;
  if(path==='/public/edition')data={demo:true};
  else if(path==='/public/home')data={sections:null};
  else if(path==='/public/industries')data=[{kind:'industry',slug:'technology',name:'Technology',count:0}];
  else if(path==='/public/locations')data=[{kind:'region',slug:'auckland',name:'Auckland',count:0}];
  else if(['/public/releases','/public/featured'].includes(path))data={items:published?[{
    slug:'published-test-announcement',title:'Published test announcement',summary:'An isolated fixture announcement.',
    company:'Test fixture',publishedAt:'2026-12-12T00:00:00Z',newsroom:null,isDemo:false,
  }]:[],next:null,previous:null};
  else if(['/public/categories','/public/tags','/public/packages'].includes(path))data=[];
  else {status=401;data={code:'unauthorized'};}
  res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store'});
  res.end(JSON.stringify(data));
});
const listener=createServer();
try{
  api.listen(0,'127.0.0.1');listener.listen(0,'127.0.0.1');
  await Promise.all([once(api,'listening'),once(listener,'listening')]);
  const port=listener.address().port;await new Promise(resolve=>listener.close(resolve));
  const origin='http://localhost:'+port;
  child=spawn(process.execPath,['node_modules/next/dist/bin/next','start','--hostname','127.0.0.1','--port',String(port)],{
    env:{...process.env,VERCEL:'1',GATEWAY_SECRET:randomBytes(32).toString('base64url'),
      PUBLIC_API_BASE_URL:'http://127.0.0.1:'+api.address().port,SITE_URL:origin,NEXT_TELEMETRY_DISABLED:'1'},
    stdio:'ignore',windowsHide:true,
  });
  for(let n=0;n<100;n++){
    if(child.exitCode!==null)throw new Error('Native Next exited');
    if((await fetch(origin+'/robots.txt',{signal:AbortSignal.timeout(1000)}).catch(()=>null))?.ok)break;
    await delay(100);
  }
  browser=await chromium.launch({headless:true});
  let audited=0, colourStates=0;
  for(const width of [390,768,1280]){
    const context=await browser.newContext({viewport:{width,height:900},colorScheme:'dark',extraHTTPHeaders:{'x-vercel-forwarded-for':'127.0.0.2'}});
    const page=await context.newPage(),errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    // Static axe checks do not cover SVG icon contrast or colours introduced by hover.
    const contrast = element => element.evaluate(el=>{
      const rgba=value=>value.match(/[\d.]+/g).map(Number);
      const over=(front,back)=>front.slice(0,3).map((v,i)=>v*(front[3]??1)+back[i]*(1-(front[3]??1)));
      const ancestors=[];
      for(let node=el;node;node=node.parentElement)ancestors.push(node);
      let background=[255,255,255];
      for(const node of ancestors.reverse())background=over(rgba(getComputedStyle(node).backgroundColor),background);
      const foreground=over(rgba(getComputedStyle(el).color),background);
      const luminance=rgb=>rgb.map(v=>{const n=v/255;return n<=.04045?n/12.92:((n+.055)/1.055)**2.4;}).reduce((sum,v,i)=>sum+v*[.2126,.7152,.0722][i],0);
      const a=luminance(foreground),b=luminance(background);
      return (Math.max(a,b)+.05)/(Math.min(a,b)+.05);
    });
    const hoverContrast=async(target,element=target,minimum=4.5)=>{
      await target.hover();
      await expect.poll(()=>contrast(element), 'Hovered text or icon must remain readable').toBeGreaterThanOrEqual(minimum);
      colourStates++;
    };
    const audit=async()=>{
      await page.evaluate(async()=>{await document.fonts.ready;});
      await expect(page.locator('html')).toHaveCSS('color-scheme',/light/);
      for(const copy of await page.locator('.rich-copy:visible').all()){
        await expect(copy).toHaveCSS('background-color','rgba(0, 0, 0, 0)');
        expect(await contrast(copy)).toBeGreaterThanOrEqual(4.5);
      }
      await expect(page.getByRole('main')).toHaveCount(1);
      expect(await page.locator('body').innerText()).not.toMatch(/\p{Emoji_Presentation}|\p{Extended_Pictographic}\uFE0F/gu);
      const inconsistentFonts=await page.evaluate(()=>Array.from(document.querySelectorAll('h1,h2,h3,h4,h5,h6,p,a,button,input,select,textarea,summary')).filter(el=>el.getClientRects().length&&!getComputedStyle(el).fontFamily.includes(el.closest('h1,h2,h3,h4,h5,h6')?'Georgia':'Public Sans Variable')).map(el=>({tag:el.tagName,family:getComputedStyle(el).fontFamily})));
      expect(inconsistentFonts,'Georgia headings and Public Sans body/controls are consistent').toEqual([]);
      const dropdownIcons=await page.evaluate(()=>({
        selects:Array.from(document.querySelectorAll('select:not([multiple]):not([size]),select:not([multiple])[size="1"]')).map(el=>getComputedStyle(el).backgroundImage.includes('data:image/svg+xml')),
        disclosures:Array.from(document.querySelectorAll('details>summary')).map(el=>getComputedStyle(el,'::after').maskImage.includes('data:image/svg+xml')),
      }));
      expect(dropdownIcons.selects.every(Boolean),'Every select uses the shared SVG chevron').toBe(true);
      expect(dropdownIcons.disclosures.every(Boolean),'Every disclosure uses the shared SVG chevron').toBe(true);
      await expect(page.getByRole('heading',{level:1})).toHaveCount(1);
      expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
      const result=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze();
      expect(result.violations.map(v=>({id:v.id,targets:v.nodes.map(n=>n.target)})),page.url()+' at '+width).toEqual([]);audited++;
    };
    assert.equal((await page.goto(origin+'/press-releases')).status(),200);
    await expect(page.locator('[data-sample-release]')).toHaveCount(3);
    await expect(page.getByText('Sample article',{exact:true})).toHaveCount(3);
    const links=await page.locator('[data-sample-release]').evaluateAll(es=>es.map(e=>e.getAttribute('href')));
    for(const image of await page.locator('.press-card img').all()){
      await image.scrollIntoViewIfNeeded();
      await expect.poll(()=>image.evaluate(img=>img.complete&&img.naturalWidth>0)).toBe(true);
    }
    await audit();
    for(const link of links){
      assert.equal((await page.goto(origin+link)).status(),200);
      await expect(page.getByRole('heading',{level:1})).toContainText('Sample:');
      await expect(page.getByRole('note')).toContainText('Fictional sample article.');
      await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content',/noindex/);
      const canonical=await page.locator('link[rel="canonical"]').getAttribute('href');
      assert.equal(new URL(canonical).pathname,link);
      await expect(page.locator('[data-sample-release]')).toHaveCount(2);
      await audit();
    }
    await page.goto(origin);
    await expect(page.locator('[data-sample-release]')).toHaveCount(3);
    if(design){
      await expect(page.getByRole('heading',{level:1})).toContainText('Press Release Distribution Service in New Zealand');
      await expect(page.getByRole('heading',{level:1})).toHaveCSS('font-style','normal');
      expect(await page.getByRole('heading',{level:1}).evaluate(el=>getComputedStyle(el).fontFamily)).toContain('Georgia');
      for(const id of ['home','list-layout','featured','sectors','why-us','recent','process-redesign','value-prop-modern','submit']){
        await expect(page.locator('#'+id)).toBeVisible();
      }
      for(const [id,colour] of [['home','rgb(7, 20, 46)'],['list-layout','rgb(255, 255, 255)'],['sectors','rgb(7, 20, 46)'],['recent','rgb(18, 18, 18)'],['process-redesign','rgb(255, 255, 255)'],['value-prop-modern','rgb(7, 20, 46)']]){
        await expect(page.locator('#'+id)).toHaveCSS('background-color',colour);
      }
      const processCards=page.locator('#process-redesign ol>li');
      await expect(processCards).toHaveCount(3);
      for(const card of await processCards.all()){
        await expect(card).toHaveCSS('background-color','rgb(7, 20, 46)');
        await expect(card.locator(':scope>div')).toHaveCSS('background-color','rgb(255, 255, 255)');
        await expect(card.locator(':scope>div>span')).toHaveCSS('background-color','rgb(7, 20, 46)');
        await expect(card.locator(':scope>div>svg')).toHaveCSS('color','rgb(7, 20, 46)');
      }
      const fontFiles=await page.evaluate(()=>performance.getEntriesByType('resource').filter(entry=>/\.(woff2?|ttf|otf)(\?|$)/.test(entry.name)).map(entry=>entry.name));
      expect(fontFiles.length).toBeGreaterThan(0);
      expect(fontFiles.every(file=>new URL(file).origin===origin),'Fonts are self-hosted').toBe(true);
      await audit();
      await page.screenshot({path:join(tmpdir(),'tpr-editorial-home-'+width+'.png'),fullPage:true});
      await page.screenshot({path:join(tmpdir(),'tpr-public-sans-home-'+width+'.png'),fullPage:false});
      await page.locator('#process-redesign').screenshot({path:join(tmpdir(),'tpr-navy-process-cards-'+width+'.png')});
      for(const selector of ['.mast .submit-link','#home a[href="/publisher/start"]','#home a[href="/press-releases"]','#recent h3 a','#sectors li a','#submit a[href="/contact"]','#submit a[href="/publisher/start"]','a[aria-label="Back to top"]']){
        await hoverContrast(page.locator(selector).first());
      }
      const menu=page.getByRole('button',{name:'Open menu',exact:true});
      if(width<1101){
        await hoverContrast(menu,menu.locator('svg'),3);
        await page.mouse.move(0,0);
        await menu.focus();
        await expect.poll(()=>contrast(menu.locator('svg')),'Focused menu icon must remain readable').toBeGreaterThanOrEqual(3);
        colourStates++;
        await expect(page.getByRole('searchbox',{name:'Search releases',exact:true})).toBeHidden();
        await menu.click();
        await expect(page.getByRole('button',{name:'Close menu',exact:true})).toHaveAttribute('aria-expanded','true');
        await expect(page.getByRole('searchbox',{name:'Search releases',exact:true})).toBeVisible();
        const close=page.getByRole('button',{name:'Close menu',exact:true});
        await hoverContrast(close,close.locator('svg'),3);
        await audit();
        await page.getByRole('searchbox',{name:'Search releases',exact:true}).press('Escape');
        await expect(menu).toBeFocused();
        await expect(menu).toHaveAttribute('aria-expanded','false');
        await menu.click();
      }else await expect(menu).toBeHidden();
      const search=page.getByRole('button',{name:'Search',exact:true});
      await hoverContrast(search,search.locator('svg'),3);
      await page.getByRole('searchbox',{name:'Search releases',exact:true}).fill('unmatched');
      await page.getByRole('button',{name:'Search',exact:true}).click();
      await expect(page).toHaveURL(/q=unmatched/);
      for(const path of ['/featured','/industries','/locations','/how-it-works','/why-us','/pricing','/faqs','/contact','/terms','/privacy','/editorial-guidelines',
        '/login','/register','/forgot-password','/reset-password','/verify-email','/staff-invite','/staff/mfa','/publisher/start','/reader','/admin']){
        assert.equal((await page.goto(origin+path)).status(),200,path);
        await audit();
      }
    }
    await page.goto(origin+'/press-releases?q=unmatched');
    await expect(page.locator('[data-sample-release]')).toHaveCount(0);
    await expect(page.getByText('No releases match this selection.',{exact:true})).toBeVisible();
    expect(errors).toEqual([]);
    await context.close();
  }
  published=true;
  const page=await browser.newPage({extraHTTPHeaders:{'x-vercel-forwarded-for':'127.0.0.2'}});
  await page.goto(origin+'/press-releases');
  await expect(page.locator('[data-sample-release]')).toHaveCount(0);
  await expect(page.locator('[data-release]')).toHaveCount(1);
  assert.equal((await page.request.get(origin+'/press-releases/samples/not-a-sample')).status(),404);
  console.info('PASS: 3 sample articles; '+audited+' page/width WCAG and overflow audits; working images, labels, noindex/canonical, filtered empty state, real-release precedence and unknown-slug 404.'+(design?' '+colourStates+' hover/focus text and SVG icon contrast checks; responsive menu, Escape focus and header search passed; 21 additional public/auth/anonymous workspace entry routes checked at each width. Local screenshots in OS temp.':''));
}finally{
  await browser?.close();
  if(child&&child.exitCode===null&&child.signalCode===null){const closed=once(child,'close');child.kill();await closed;}
  api.closeAllConnections();await new Promise(resolve=>api.close(resolve));
  if(listener.listening)await new Promise(resolve=>listener.close(resolve));
}
