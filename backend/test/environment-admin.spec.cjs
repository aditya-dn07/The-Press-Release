const {randomBytes}=require('node:crypto');
let settings;
beforeAll(async()=>{({environmentAdminSettings:settings}=await import('../dist/staff/environment-admin.js'));});
it('requires explicit opt-in and a complete server-only credential pair',()=>{
  expect(settings({})).toBeNull();
  expect(settings({ADMIN_EMAIL:'operator@example.invalid',ADMIN_PASSWORD:randomBytes(24).toString('base64url')})).toBeNull();
  expect(()=>settings({ADMIN_ENV_ENABLED:'yes'})).toThrow('ADMIN_ENV_ENABLED');
  for(const input of [{},{ADMIN_EMAIL:'bad'},{ADMIN_EMAIL:'operator@example.invalid',ADMIN_PASSWORD:'short'}])
    expect(()=>settings({...input,ADMIN_ENV_ENABLED:'true'})).toThrow('administrator configuration');
  expect(settings({ADMIN_ENV_ENABLED:'true',ADMIN_EMAIL:' Owner@Example.invalid ',ADMIN_PASSWORD:randomBytes(24).toString('base64url')}))
    .toMatchObject({email:'owner@example.invalid',name:'Site Administrator'});
});

it('keeps database errors and credential material out of startup failures',async()=>{
  const {EnvironmentAdministrator}=await import('../dist/staff/environment-admin.js');
  const env={NODE_ENV:'development',ADMIN_ENV_ENABLED:'true',ADMIN_EMAIL:'operator@example.invalid',ADMIN_PASSWORD:randomBytes(24).toString('base64url')};
  const before=Object.fromEntries(Object.keys(env).map(key=>[key,process.env[key]]));Object.assign(process.env,env);
  try{await expect(new EnvironmentAdministrator({$transaction:async()=>{throw Error(env.ADMIN_PASSWORD);}}).onApplicationBootstrap())
    .rejects.toThrow(/^Environment administrator synchronisation failed\. Check operator settings and database availability\.$/);}
  finally{for(const [key,value]of Object.entries(before)){if(value===undefined)delete process.env[key];else process.env[key]=value;}}
});
