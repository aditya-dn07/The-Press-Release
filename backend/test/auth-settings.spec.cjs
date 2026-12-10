const { randomBytes } = require('node:crypto');
let authSettings;
const env = { NODE_ENV: 'test', AUTH_SECRET: randomBytes(48).toString('base64url'),
  MFA_ENCRYPTION_KEY: randomBytes(32).toString('base64url'),
  COOKIE_SECURE: 'false', MAIL_TRANSPORT: 'test' };
beforeAll(async () => { ({ authSettings } = await import('../dist/auth/settings.js')); });

it.each([
  { AUTH_SECRET: '' }, { AUTH_SECRET: 'x'.repeat(40) }, { COOKIE_SAMESITE: 'None' },
  { COOKIE_HTTP_ONLY: 'false' }, { COOKIE_DOMAIN: 'localhost;foo' }, { COOKIE_PATH: 'invalid' },
  { COOKIE_LIFETIME_SECONDS: '-1' }, { MAIL_TRANSPORT: 'unknown' },
  { INVITATION_TTL_SECONDS: '59' }, { INVITATION_TTL_SECONDS: '2592001' }, { INVITATION_TTL_SECONDS: 'not-a-number' },
  { MFA_ENCRYPTION_KEY: undefined }, { MFA_ENCRYPTION_KEY: 'invalid' },
])('rejects unsafe settings', change => {
  expect(() => authSettings({ ...env, ...change })).toThrow();
});

it('fails closed in production for insecure cookies and the test-only sender', () => {
  expect(() => authSettings({ ...env, NODE_ENV: 'production' })).toThrow(/Secure/);
  expect(() => authSettings({ ...env, NODE_ENV: 'production', COOKIE_SECURE: 'true' })).toThrow(/mail transport/);
});

it('requires a dedicated MFA key in production before the independent mail gate', () => {
  expect(() => authSettings({...env,NODE_ENV:'production',COOKIE_SECURE:'true',MFA_ENCRYPTION_KEY:undefined})).toThrow(/MFA_ENCRYPTION_KEY/);
  const key=randomBytes(32).toString('base64url');
  expect(() => authSettings({...env,AUTH_SECRET:key,MFA_ENCRYPTION_KEY:key})).toThrow(/MFA_ENCRYPTION_KEY/);
});

it('refuses actual built production startup with a missing MFA key',()=>{
  const {spawnSync}=require('node:child_process');
  const child=spawnSync(process.execPath,['dist/main.js'],{encoding:'utf8',timeout:10000,
    env:{...process.env,NODE_ENV:'production',AUTH_SECRET:randomBytes(48).toString('base64url'),
      MFA_ENCRYPTION_KEY:'',COOKIE_SECURE:'true',MAIL_TRANSPORT:'test',PORT:'31999',FRONTEND_URL:'http://localhost:3000',
      DATABASE_URL:'postgresql://127.0.0.1:1/unreachable'}});
  expect(child.status).toBe(1);expect(child.stdout+child.stderr).toMatch(/MFA_ENCRYPTION_KEY/);
});
it('renders a Secure, HttpOnly cookie with the configured domain, path and lifetime', async () => {
  const { AuthSettings } = await import('../dist/auth/settings.js');
  const local = { ...env, COOKIE_SECURE: 'true', COOKIE_NAME: 'reader_session',
    COOKIE_SAMESITE: 'Strict', COOKIE_DOMAIN: 'example.invalid', COOKIE_PATH: '/reader',
    COOKIE_LIFETIME_SECONDS: '600' };
  const previous = Object.fromEntries(Object.keys(local).map(key => [key, process.env[key]]));
  try {
    Object.assign(process.env, local);
    expect(new AuthSettings().cookie('fixture')).toBe(
      'reader_session=fixture; Path=/reader; HttpOnly; SameSite=Strict; Max-Age=600; Secure; Domain=example.invalid',
    );
  } finally {
    for (const [key, value] of Object.entries(previous)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
});

it('defaults invitation lifetime to seven days and accepts a configured technical bound', () => {
  expect(authSettings(env).INVITATION_TTL_SECONDS).toBe(604800);
  expect(authSettings({...env, INVITATION_TTL_SECONDS:'120'}).INVITATION_TTL_SECONDS).toBe(120);
});

it('blocks the local break-glass executable in production before database access',()=>{
  const {spawnSync}=require('node:child_process');
  const child=spawnSync(process.execPath,['dist/staff/break-glass.js',require('node:crypto').randomUUID(),'Test operator','Test recovery'],{
    env:{...process.env,NODE_ENV:'production',MAIL_TRANSPORT:'local-outbox'},encoding:'utf8',timeout:10000});
  expect(child.status).toBe(1);
  expect(child.stderr).toContain('Recovery refused');
});
