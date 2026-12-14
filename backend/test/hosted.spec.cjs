const {randomBytes,createHmac,randomUUID}=require('node:crypto');
const {Buffer}=require('node:buffer');
const {jest:jestApi}=require('@jest/globals');
let readConfig,authSettings,ResendMail,signedClientAddress,ClientNotifications;
const production=()=>({NODE_ENV:'production',PORT:'3100',DATABASE_URL:'postgresql://localhost/test',FRONTEND_URL:'https://app.example.invalid',REDIS_URL:'redis://cache.internal:6379',AUTH_SECRET:randomBytes(48).toString('base64url'),MFA_ENCRYPTION_KEY:randomBytes(32).toString('base64url'),GATEWAY_SECRET:randomBytes(32).toString('base64url'),MAIL_TRANSPORT:'resend',RESEND_API_KEY:'re_'+randomBytes(24).toString('base64url'),MAIL_FROM:'no-reply@example.invalid',COOKIE_SECURE:'true'});
beforeAll(async()=>{({readConfig}=await import('../dist/config.js'));({authSettings}=await import('../dist/auth/settings.js'));({ResendMail}=await import('../dist/auth/resend-mail.js'));({signedClientAddress}=await import('../dist/gateway.js'));({ClientNotifications}=await import('../dist/client/notifications.service.js'));});
it('accepts private DNS and authenticated TLS Redis only for production',()=>{
  const env=production();expect(readConfig(env).redisUrl.hostname).toBe('cache.internal');
  const url=new URL('rediss://cache.example.invalid:6380/0');url.username='default';url.password=randomBytes(16).toString('hex');
  expect(readConfig({...env,REDIS_URL:url.href}).redisUrl.protocol).toBe('rediss:');
  expect(()=>readConfig({...env,NODE_ENV:'test'})).toThrow('REDIS_URL');
  expect(()=>readConfig({...env,REDIS_URL:'https://cache.internal'})).toThrow('REDIS_URL');
});
it('permits a live sender while retaining production cookie, sender and independent-secret gates',()=>{
  const env=production();expect(authSettings(env).MAIL_TRANSPORT).toBe('resend');
  for(const change of [{RESEND_API_KEY:''},{MAIL_FROM:'invalid'},{GATEWAY_SECRET:''},{GATEWAY_SECRET:env.MFA_ENCRYPTION_KEY},{COOKIE_SECURE:'false'},{MAIL_TRANSPORT:'local-outbox'}])expect(()=>authSettings({...env,...change})).toThrow();
});
it('binds gateway identity to the path, method and a recent timestamp',()=>{
  const env=production(),timestamp=String(Date.now()),ip='203.0.113.8',method='POST',url='/auth/mfa/verify';
  const signature=createHmac('sha256',Buffer.from(env.GATEWAY_SECRET,'base64url')).update([ip,timestamp,method,url].join('\n')).digest('hex');
  const req={method,url,socket:{remoteAddress:'127.0.0.1'},headers:{'x-tpr-client-address':ip,'x-tpr-client-time':timestamp,'x-tpr-client-signature':signature,'x-forwarded-for':'203.0.113.99'}};
  expect(signedClientAddress(req,env)).toBe(ip);
  for(const change of [{url:'/auth/login'},{method:'GET'},{headers:{...req.headers,'x-tpr-client-address':'203.0.113.9'}},{headers:{'x-forwarded-for':ip}}])expect(signedClientAddress({...req,...change},env)).toBeNull();
  expect(signedClientAddress(req,env,Number(timestamp)+60001)).toBeNull();
});
it('awaits provider acceptance, sends plain contact text and uses a fixed HTTPS destination',async()=>{
  const old=global.fetch,env=production(),calls=[];let accept;
  global.fetch=(...args)=>{calls.push(args);return new Promise(r=>{accept=r;});};
  try{
    let done=false;const task=new ResendMail(env.RESEND_API_KEY,env.MAIL_FROM).send({purpose:'contact',to:'owner@example.invalid',name:'<script>visitor</script>',email:'visitor@example.invalid',body:'<script>untrusted</script>'}).then(()=>{done=true;});
    expect(done).toBe(false);expect(calls[0][0]).toBe('https://api.resend.com/emails');
    const payload=JSON.parse(calls[0][1].body);expect(payload.html).toBeUndefined();expect(payload.reply_to).toBe('visitor@example.invalid');expect(payload.text).toContain('<script>untrusted</script>');
    accept({ok:true,json:async()=>({id:randomUUID()})});await task;expect(done).toBe(true);
  }finally{global.fetch=old;}
});
it('keeps verification fragments in mail only and redacts provider failures',async()=>{
  const old=global.fetch,env=production(),token=randomBytes(32).toString('base64url');let payload;
  global.fetch=async(_,args)=>{payload=JSON.parse(args.body);return {ok:true,json:async()=>({id:randomUUID()})};};
  try{
    const sender=new ResendMail(env.RESEND_API_KEY,env.MAIL_FROM);
    await sender.send({purpose:'verify_email',to:'reader@example.invalid',url:'https://app.example.invalid/verify-email#'+token});
    expect(payload.text).toContain('/verify-email#'+token);expect(payload.html).toBeUndefined();
    global.fetch=async()=>{throw new Error(env.RESEND_API_KEY+' '+token);};
    await expect(sender.send({purpose:'verify_email',to:'reader@example.invalid',url:'https://app.example.invalid/verify-email#'+token})).rejects.toThrow(/^Mail delivery unavailable$/);
    global.fetch=async()=>({ok:true,json:async()=>({error:'not delivered'})});
    await expect(sender.send({purpose:'verify_email',to:'reader@example.invalid',url:'https://app.example.invalid/verify-email#'+token})).rejects.toThrow(/^Mail delivery unavailable$/);
  }finally{global.fetch=old;}
});
it('does not mark a notification sent before an asynchronous mail handoff succeeds',async()=>{
  const updates=[];let accept,started;
  const dispatch=new Promise(r=>{started=r;});
  const db={notification:{findMany:async()=>[{id:randomUUID(),state:'pending',attempts:0,template:'Release published',recipient:{email:'reader@example.invalid'}}],updateMany:async v=>{updates.push(v.data);return {count:1};},update:async v=>{updates.push(v.data);}}};
  const service=new ClientNotifications(db,{send:()=>{started();return new Promise(r=>{accept=r;});}});
  const task=service.flush(randomUUID());await dispatch;
  expect(updates.some(v=>v.state==='sent')).toBe(false);
  accept();await task;expect(updates.some(v=>v.state==='sent')).toBe(true);
});
it('persists an asynchronous provider rejection as retryable failure instead of sent',async()=>{
  const updates=[];
  const db={notification:{findMany:async()=>[{id:randomUUID(),state:'pending',attempts:0,template:'Release published',recipient:{email:'reader@example.invalid'}}],updateMany:async v=>{updates.push(v.data);return {count:1};},update:async v=>{updates.push(v.data);}}};
  await new ClientNotifications(db,{send:async()=>{throw new Error('Provider unavailable');}}).flush(randomUUID());
  expect(updates.some(v=>v.state==='sent')).toBe(false);expect(updates.some(v=>v.state==='failed'&&v.retryAt instanceof Date)).toBe(true);
});

it('keeps generic challenge acknowledgements during a provider outage without hiding database failures',async()=>{
  const {AuthController}=await import('../dist/auth/auth.controller.js'),{MailDeliveryError}=await import('../dist/auth/mail.js');
  const unavailable=async()=>{throw new MailDeliveryError();};
  const controller=new AuthController({register:unavailable,request:unavailable},{});
  const password=randomBytes(24).toString('base64url');
  await expect(controller.register({email:'reader@example.invalid',name:'Reader',password})).resolves.toEqual({accepted:true});
  await expect(controller.resend({email:'reader@example.invalid'})).resolves.toEqual({accepted:true});
  await expect(controller.requestReset({email:'reader@example.invalid'})).resolves.toEqual({accepted:true});
  await expect(new AuthController({request:async()=>{throw new Error('Database unavailable');}},{}).resend({email:'reader@example.invalid'})).rejects.toThrow('Database unavailable');
});

it('requires Redis by default and permits omission only when explicitly disabled',()=>{
  const env=production();delete env.REDIS_URL;
  expect(()=>readConfig(env)).toThrow('REDIS_URL');
  expect(readConfig({...env,REDIS_ENABLED:'false'}).redisUrl).toBeUndefined();
  expect(()=>readConfig({...env,REDIS_ENABLED:'invalid'})).toThrow('REDIS_ENABLED');
});
it('allows explicitly disabled production mail without allowing test senders or insecure cookies',()=>{
  const env={...production(),MAIL_TRANSPORT:'disabled'};delete env.RESEND_API_KEY;delete env.MAIL_FROM;
  expect(authSettings(env).MAIL_TRANSPORT).toBe('disabled');
  expect(()=>authSettings({...env,COOKIE_SECURE:'false'})).toThrow('Secure');
  for(const transport of ['test','local-outbox'])expect(()=>authSettings({...env,MAIL_TRANSPORT:transport})).toThrow('mail transport');
});
it('rejects disabled-mail auth requests before any account lookup or mutation',async()=>{
  const {AuthController}=await import('../dist/auth/auth.controller.js');
  const identity={register:jestApi.fn(),request:jestApi.fn()};
  const controller=new AuthController(identity,{values:{MAIL_TRANSPORT:'disabled'}});
  await expect(controller.register({})).rejects.toMatchObject({status:503});
  for(const email of ['known@example.invalid','unknown@example.invalid']){
    await expect(controller.resend({email})).rejects.toMatchObject({status:503});
    await expect(controller.requestReset({email})).rejects.toMatchObject({status:503});
  }
  expect(identity.register).not.toHaveBeenCalled();expect(identity.request).not.toHaveBeenCalled();
});
it('never acknowledges delivery when mail is explicitly disabled',async()=>{
  const {DisabledMail}=await import('../dist/auth/mail.js');
  expect(()=>new DisabledMail().send({purpose:'verify_email',to:'reader@example.invalid',url:'https://app.example.invalid'})).toThrow();
});
it('does not accept future schedules when the queue is disabled',async()=>{
  const {PublicationService}=await import('../dist/publishing/publication.service.js');
  const previous=process.env.REDIS_ENABLED;process.env.REDIS_ENABLED='false';
  const env=production(),saved={};for(const key of ['NODE_ENV','PORT','DATABASE_URL','FRONTEND_URL']){saved[key]=process.env[key];process.env[key]=env[key];}
  const db={$transaction:jestApi.fn()};
  try{await expect(new PublicationService(db,{}, {},{}).schedule({},randomUUID(),1,'2099-01-01T00:00:00Z')).rejects.toMatchObject({status:503});expect(db.$transaction).not.toHaveBeenCalled();}
  finally{if(previous===undefined)delete process.env.REDIS_ENABLED;else process.env.REDIS_ENABLED=previous;for(const [key,value] of Object.entries(saved)){if(value===undefined)delete process.env[key];else process.env[key]=value;}}
});
