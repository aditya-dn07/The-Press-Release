const {fixture}=require('./public-fixture.cjs');
const {URLSearchParams}=require('node:url');
const fs=require('node:fs'),path=require('node:path');
const origin='http://localhost:32179';
let f;
beforeAll(async()=>{f=await fixture(origin);});
afterAll(async()=>{if(f)await f.close();});
async function get(route,base=f.base){
  const res=await fetch(base+'/public/'+route);
  expect(res.status).toBe(200);return res.json();
}
const cardKeys=['image','company','isDemo','newsroom','publishedAt','slug','summary','title'].sort();
const privateStatuses=['draft','submitted','inreview','changesrequested','resubmitted','approved','scheduled','rejected','withdrawn'];
it('keeps versioned seeds idempotent and indexed search available',async()=>{
  const rows=()=>f.db.query('SELECT id,slug FROM "Release" ORDER BY slug');
  const before=await rows();f.seed();expect((await rows()).rows).toEqual(before.rows);
  const versions=await f.db.query('SELECT count(*)::int AS n FROM "Release" r JOIN "ReleaseVersion" v ON (v."releaseId",v."organisationId")=(r.id,r."organisationId") WHERE r.status=\'Published\'');
  expect(versions.rows[0].n).toBe(48);
  expect((await f.db.query('SELECT count(DISTINCT r.id)::int AS n FROM "Release" r JOIN "ReleaseVersion" v ON v."releaseId"=r.id WHERE r.status=\'Published\'')).rows[0].n).toBe(36);
  expect((await f.db.query("SELECT indexname FROM pg_indexes WHERE indexname IN ('public_release_search','public_company_search','public_tag_search') AND indexdef LIKE '%gin%'")).rowCount).toBe(3);
});
it('excludes every private status, future publication and ineligible organisations from all projections and totals',async()=>{
  const slug='demo-bulletin-01';
  const room=(await get('releases/'+slug)).newsroom;
  const baseCount=(await get('releases?limit=50')).items.length;
  async function verifyHidden(slugs,expected){
    const [all,featured,related,search,industries,places,newsroom]=await Promise.all([
      get('releases?limit=50'),get('featured?limit=50'),get('releases/demo-bulletin-02/related'),get('releases?q=fieldwork&limit=50'),
      get('industries'),get('locations'),get('newsrooms/demo-coastal-studio?limit=50')]);
    for(const result of [all,featured,related,search,newsroom])expect(result.items.some(x=>slugs.includes(x.slug))).toBe(false);
    expect(all.items).toHaveLength(expected);
    expect(industries.reduce((a,c)=>a+c.count,0)).toBe(expected);
    expect(places.filter(c=>c.kind==='city').reduce((a,c)=>a+c.count,0)).toBe(expected);
    expect(places.filter(c=>c.kind==='region').reduce((a,c)=>a+c.count,0)).toBe(expected);
    for(const s of slugs) for(const end of ['', '/related']) expect((await fetch(f.base+'/public/releases/'+s+end)).status).toBe(404);
  }
  expect(baseCount).toBe(36);
  await verifyHidden(privateStatuses.map(s=>'demo-private-'+s),36);
  await f.db.query('UPDATE "Release" SET "publishedAt"=now()+interval \'1 day\' WHERE slug=$1',[slug]);
  try{await verifyHidden([slug],35);}finally{await f.db.query('UPDATE "Release" SET "publishedAt"=\'2026-02-01\' WHERE slug=$1',[slug]);}
  const roomSlugs=(await get('newsrooms/'+room+'?limit=50')).items.map(r=>r.slug);
  for(const status of ['suspended','denied']){
    await f.db.query('UPDATE organisation SET "verificationStatus"=$1 WHERE slug=$2',[status,room]);
    try{await verifyHidden(roomSlugs,24);expect((await fetch(f.base+'/public/newsrooms/'+room)).status).toBe(404);}
    finally{await f.db.query('UPDATE organisation SET "verificationStatus"=\'verified\' WHERE slug=$1',[room]);}
  }
  for(const set of ['"newsroomActive"=false','"verificationStatus"=\'unverified\'']){
    await f.db.query('UPDATE organisation SET '+set+' WHERE slug=$1',[room]);
    try{expect((await fetch(f.base+'/public/newsrooms/'+room)).status).toBe(404);expect((await get('releases/'+slug)).newsroom).toBeNull();}
    finally{await f.db.query('UPDATE organisation SET "newsroomActive"=true,"verificationStatus"=\'verified\' WHERE slug=$1',[room]);}
  }
});
it('whitelists every projection and removes demo records and newsrooms with demo mode disabled',async()=>{
  const list=await get('releases');const item=list.items[0],slug=item.slug;
  for(const route of ['releases','featured','releases/'+slug+'/related','newsrooms/'+item.newsroom]){
    const body=await get(route);expect(Object.keys(body).sort()).toEqual((route.startsWith('newsrooms/')?
      ['logo','items','next','previous','slug','name','isDemo','description','website','socialLinks']:['items','next','previous']).sort());
    expect(body.items.length).toBeGreaterThan(0);for(const row of body.items)expect(Object.keys(row).sort()).toEqual(cardKeys);
  }
  expect(Object.keys(await get('releases/'+slug)).sort()).toEqual([...cardKeys,'body','media'].sort());
  for(const route of ['industries','locations'])for(const row of await get(route))expect(Object.keys(row).sort()).toEqual(['count','kind','name','slug']);
  for(const row of await get('newsrooms')) expect(Object.keys(row).sort()).toEqual(['isDemo','name','slug']);
  expect(await get('edition')).toEqual({demo:true});
  const off=await f.api(false);
  expect((await get('releases',off)).items).toEqual([]);expect(await get('newsrooms',off)).toEqual([]);
  expect((await get('industries',off)).every(c=>c.count===0)).toBe(true);
  expect((await fetch(off+'/public/releases/'+slug)).status).toBe(404);
});
it('combines indexed keyword, taxonomy, date and featured filters and validates input',async()=>{
  const q=new URLSearchParams({q:'Field studio fieldwork',industry:'agriculture',region:'waikato',city:'hamilton',from:'2026-02-01',to:'2026-02-01',featured:'true'});
  expect((await get('releases?'+q)).items.map(i=>i.slug)).toEqual(['demo-bulletin-01']);
  q.set('region','otago');expect((await get('releases?'+q)).items).toEqual([]);
  for(const word of ['estuaries','demonstration','fieldwork','coastal']){
    expect((await get('releases?q='+word)).items.length).toBeGreaterThan(0);
  }
  for(const term of ["trial' ; --","<unknown> & %","$1 OR imaginary"]) expect((await get('releases?q='+encodeURIComponent(term))).items).toEqual([]);
  for(const query of ['sort=random','limit=51','limit=0','page=oops','from=2026-02-30','q='+'a'.repeat(161)])expect((await fetch(f.base+'/public/releases?'+query)).status).toBe(400);
  expect((await get('featured?limit=50')).items).toHaveLength(5);
});
it('traverses tied publication times in both directions with no duplicates or gaps',async()=>{
  const all=(await get('releases?limit=50')).items.map(r=>r.slug);
  const first=await get('releases?sort=oldest&limit=5');
  expect(first.items.map(row=>row.slug)).toEqual([...all].reverse().slice(0,5));
  const second=await get('releases?sort=oldest&limit=5&page='+first.next);
  expect((await get('releases?sort=oldest&limit=5&page='+second.previous)).items).toEqual(first.items);
  const pages=[];let cursor=null;
  do{const page=await get('releases?limit=5'+(cursor?'&page='+cursor:''));pages.push(page);cursor=page.next;}while(cursor);
  expect(pages.flatMap(p=>p.items.map(r=>r.slug))).toEqual(all);expect(new Set(all).size).toBe(36);
  for(let n=pages.length-1;n>0;n--)expect((await get('releases?limit=5&page='+pages[n].previous)).items).toEqual(pages[n-1].items);
});
it('delivers valid enquiries only to the operator outbox, and bounds submissions',async()=>{
  const post=(body,source=origin)=>fetch(f.base+'/contact',{method:'POST',headers:{Origin:source,'Content-Type':'application/json'},body:JSON.stringify(body)});
  const valid={name:'Test visitor',email:'reader@example.invalid',message:'Local delivery check',website:'',consent:true};
  expect((await post({...valid,email:'bad'})).status).toBe(400);
  expect((await post({...valid,message:'x'.repeat(4001)})).status).toBe(400);
  expect((await post({...valid,website:'filled'})).status).toBe(400);
  expect((await post(valid,'http://localhost:1234')).status).toBe(403);
  expect((await post(valid)).status).toBe(204);
  expect((await post(valid)).status).toBe(429);
  const messages=fs.readdirSync(f.dir);expect(messages).toHaveLength(1);
  expect(JSON.parse(fs.readFileSync(path.join(f.dir,messages[0]),'utf8'))).toMatchObject({to:'operator@example.invalid',purpose:'contact',body:valid.message,email:valid.email});
});
