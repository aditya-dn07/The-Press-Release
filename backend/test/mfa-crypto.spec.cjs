const { randomBytes, randomUUID } = require('node:crypto');
const { Buffer } = require('node:buffer');
let OTPAuth;
beforeAll(async()=>{ OTPAuth=await import('otpauth'); });

// RFC 6238 Appendix B, checked https://www.rfc-editor.org/rfc/rfc6238 2026-12-09.
// Public standard test material only, never an application credential.
const vectors=[
  [59, '94287082','46119246','90693936'],
  [1111111109,'07081804','68084774','25091201'],
  [1111111111,'14050471','67062674','99943326'],
  [1234567890,'89005924','91819424','93441116'],
  [2000000000,'69279037','90698825','38618901'],
  [20000000000,'65353130','77737706','47863826'],
];
for(const [index,algorithm,length] of [[1,'SHA1',20],[2,'SHA256',32],[3,'SHA512',64]]) {
  it.each(vectors)('RFC 6238 '+algorithm+' timestamp %s', (seconds,...expected)=>{
    const seed=Array.from({length},(_,i)=>String((i+1)%10)).join('');
    const totp=new OTPAuth.TOTP({issuer:'RFC fixture',label:'Public standard vector',algorithm,
      digits:8,period:30,secret:OTPAuth.Secret.fromUTF8(seed)});
    const code=expected[index-1], timestamp=seconds*1000;
    expect(totp.generate({timestamp})).toBe(code);
    expect(totp.validate({token:code,timestamp,window:0})).toBe(0);
    expect(totp.validate({token:code,timestamp,window:0,afterCounter:totp.counter({timestamp})})).toBeNull();
    expect(OTPAuth.URI.parse(totp.toString()).generate({timestamp})).toBe(code);
  });
}

it('encrypts with independent random IVs and authenticates both IDs and the complete ciphertext',async()=>{
  const {encryptMfaSecret,decryptMfaSecret}=await import('../dist/auth/mfa-crypto.js');
  const key=randomBytes(32),user=randomUUID(),credential=randomUUID(),secret=new OTPAuth.Secret({size:20}).base32;
  const a=encryptMfaSecret(key,user,credential,secret),b=encryptMfaSecret(key,user,credential,secret);
  expect(a).not.toBe(b);expect(a.startsWith('v1.')).toBe(true);expect(a).not.toContain(secret);
  expect(decryptMfaSecret(key,user,credential,a)).toBe(secret);
  for(const [k,u,c] of [[randomBytes(32),user,credential],[key,randomUUID(),credential],[key,user,randomUUID()]]) {
    expect(()=>decryptMfaSecret(k,u,c,a)).toThrow();
  }
  const parts=a.split('.'),damaged=Buffer.from(parts[3],'base64url');damaged[0]^=1;parts[3]=damaged.toString('base64url');
  expect(()=>decryptMfaSecret(key,user,credential,parts.join('.'))).toThrow();
  expect(()=>decryptMfaSecret(key,user,credential,a.replace(/^v1/,'v2'))).toThrow();
});

it('domain-separates backup hashes by credential and never returns the random code',async()=>{
  const {backupDigest}=await import('../dist/auth/mfa-crypto.js');
  const code=randomBytes(16).toString('base64url'),credential=randomUUID();
  expect(backupDigest(credential,code)).toMatch(/^[a-f0-9]{64}$/);
  expect(backupDigest(credential,code)).not.toContain(code);
  expect(backupDigest(credential,code)).not.toBe(backupDigest(randomUUID(),code));
});
