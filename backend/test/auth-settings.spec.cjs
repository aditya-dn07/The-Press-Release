const { randomBytes } = require('node:crypto');
let authSettings;
const env = { NODE_ENV: 'test', AUTH_SECRET: randomBytes(48).toString('base64url'),
  COOKIE_SECURE: 'false', MAIL_TRANSPORT: 'test' };
beforeAll(async () => { ({ authSettings } = await import('../dist/auth/settings.js')); });

it.each([
  { AUTH_SECRET: '' }, { AUTH_SECRET: 'x'.repeat(40) }, { COOKIE_SAMESITE: 'None' },
  { COOKIE_HTTP_ONLY: 'false' }, { COOKIE_DOMAIN: 'localhost;foo' }, { COOKIE_PATH: 'invalid' },
  { COOKIE_LIFETIME_SECONDS: '-1' }, { MAIL_TRANSPORT: 'unknown' },
  { INVITATION_TTL_SECONDS: '59' }, { INVITATION_TTL_SECONDS: '2592001' }, { INVITATION_TTL_SECONDS: 'not-a-number' },
])('rejects unsafe settings', change => {
  expect(() => authSettings({ ...env, ...change })).toThrow();
});

it('fails closed in production for insecure cookies and the test-only sender', () => {
  expect(() => authSettings({ ...env, NODE_ENV: 'production' })).toThrow(/Secure/);
  expect(() => authSettings({ ...env, NODE_ENV: 'production', COOKIE_SECURE: 'true' })).toThrow(/mail transport/);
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
