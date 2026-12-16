const {randomBytes}=require('node:crypto');
let BrevoMail,authSettings;
const key=randomBytes(48).toString('base64url');
beforeAll(async()=>{({BrevoMail}=await import('../dist/auth/brevo-mail.js'));({authSettings}=await import('../dist/auth/settings.js'));});
it('accepts Brevo only with its private key, sender, secure cookie and independent gateway key',()=>{
  const env={NODE_ENV:'production',AUTH_SECRET:randomBytes(48).toString('base64url'),MFA_ENCRYPTION_KEY:randomBytes(32).toString('base64url'),GATEWAY_SECRET:randomBytes(32).toString('base64url'),COOKIE_SECURE:'true',MAIL_TRANSPORT:'brevo',BREVO_API_KEY:key,MAIL_FROM:'owner@example.invalid'};
  expect(authSettings(env).MAIL_TRANSPORT).toBe('brevo');
  for(const change of [{BREVO_API_KEY:''},{BREVO_API_KEY:key+'\n'},{MAIL_FROM:'invalid'},{COOKIE_SECURE:'false'}])expect(()=>authSettings({...env,...change})).toThrow();
});
it('sends clickable verification links to a fixed destination and waits for acceptance',async()=>{
  const old=global.fetch,calls=[];let accept;
  global.fetch=(...args)=>{calls.push(args);return new Promise(resolve=>{accept=resolve;});};
  try{
    let done=false;const url='https://app.example.invalid/verify-email#'+randomBytes(32).toString('base64url');
    const task=new BrevoMail(key,'owner@example.invalid').send({purpose:'verify_email',to:'reader@example.invalid',url}).then(()=>{done=true;});
    expect(done).toBe(false);expect(calls[0][0]).toBe('https://api.brevo.com/v3/smtp/email');
    const payload=JSON.parse(calls[0][1].body);expect(payload.textContent).toContain(url);expect(payload.htmlContent).toContain('href="'+url+'"');
    expect(payload.to).toEqual([{email:'reader@example.invalid'}]);expect(payload.replyTo.email).toBe('owner@example.invalid');
    accept({ok:true,json:async()=>({messageId:'<fixture@example.invalid>'})});await task;expect(done).toBe(true);
  }finally{global.fetch=old;}
});
it('escapes untrusted contact text and never exposes provider errors',async()=>{
  const old=global.fetch;let payload;
  global.fetch=async(_,args)=>{payload=JSON.parse(args.body);return {ok:true,json:async()=>({messageId:'fixture'})};};
  const sender=new BrevoMail(key,'owner@example.invalid'),message={purpose:'contact',to:'owner@example.invalid',name:'<script>visitor</script>',email:'reader@example.invalid',body:'<script>untrusted</script>'};
  try{
    await sender.send(message);expect(payload.replyTo.email).toBe(message.email);expect(payload.htmlContent).not.toContain('<script>');expect(payload.textContent).toContain(message.body);
    global.fetch=async()=>{throw Error(key);};await expect(sender.send(message)).rejects.toThrow(/^Mail delivery unavailable$/);
    global.fetch=async()=>({ok:true,json:async()=>({})});await expect(sender.send(message)).rejects.toThrow(/^Mail delivery unavailable$/);
  }finally{global.fetch=old;}
});
