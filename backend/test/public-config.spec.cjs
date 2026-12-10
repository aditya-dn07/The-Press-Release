let readConfig;
beforeAll(async()=>{({readConfig}=await import('../dist/config.js'));});
const config={NODE_ENV:'test',DATABASE_URL:'postgresql://localhost/test',REDIS_URL:'redis://localhost',FRONTEND_URL:'http://localhost:3000',PORT:'3100'};
it('defaults to hidden demos and refuses production demo mode',()=>{
  expect(readConfig(config).showDemo).toBe(false);
  expect(readConfig({...config,SHOW_DEMO_CONTENT:'true'}).showDemo).toBe(true);
  expect(()=>readConfig({...config,NODE_ENV:'production',SHOW_DEMO_CONTENT:'true'})).toThrow('SHOW_DEMO_CONTENT');
  expect(()=>readConfig({...config,SHOW_DEMO_CONTENT:'1'})).toThrow('SHOW_DEMO_CONTENT');
});
it('validates the configured contact recipient',()=>{
  expect(()=>readConfig({...config,CONTACT_RECIPIENT:'invalid'})).toThrow('CONTACT_RECIPIENT');
});
