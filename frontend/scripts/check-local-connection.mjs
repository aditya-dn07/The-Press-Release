import { chromium, expect } from '@playwright/test';
import { createRequire } from 'node:module';
import { readFileSync, readdirSync, existsSync, rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { randomUUID, randomBytes } from 'node:crypto';
import { createServer } from 'node:http';

const require = createRequire(import.meta.url);
const { parse } = require('../../backend/node_modules/dotenv');
const settings = parse(readFileSync(new URL('../../backend/.env', import.meta.url)));
const site = URL.parse(settings.FRONTEND_URL ?? '');
const database = URL.parse(settings.DATABASE_URL ?? '');
const port = Number(settings.PORT);
if (settings.NODE_ENV !== 'development' || !site || site.protocol !== 'http:' ||
    !['localhost', '127.0.0.1'].includes(site.hostname) || site.origin !== settings.FRONTEND_URL ||
    settings.MAIL_TRANSPORT !== 'local-outbox' || database?.hostname !== '127.0.0.1' || database.port !== '55432' ||
    database.pathname !== '/press_release' || !['postgres:', 'postgresql:'].includes(database.protocol) ||
    !Number.isInteger(port) || port < 1 || port > 65535) throw Error('A running local development site with Compose PostgreSQL and local-outbox mail is required');
const api = 'http://127.0.0.1:' + port;
const outbox = fileURLToPath(new URL('../../backend/.local/outbox/', import.meta.url));
const email = 'connection-' + randomUUID() + '@example.invalid';
const password = randomBytes(24).toString('base64url');
const replacement = randomBytes(24).toString('base64url');
const ownMail = () => existsSync(outbox) ? readdirSync(outbox).filter(name => name.endsWith('.json'))
  .map(name => ({ path: join(outbox, name), message: JSON.parse(readFileSync(join(outbox, name), 'utf8')) }))
  .filter(row => row.message.to === email) : [];
const message = purpose => {
  const row = ownMail().find(row => row.message.purpose === purpose);
  if (!row) throw Error('Expected the temporary account message in the local outbox');
  return row.message;
};

const browser = await chromium.launch({ headless: true });
const context = await browser.newContext({ baseURL: site.origin, viewport: { width: 1440, height: 900 } });
const page = await context.newPage();
let created = false, deleted = false, mock;
try {
  expect((await page.goto('/')).status()).toBe(200);
  const allowed = await page.evaluate(async base => {
    const response = await fetch(base + '/health/ready', { credentials: 'include' });
    return { status: response.status, body: await response.json() };
  }, api);
  expect(allowed).toEqual({ status: 200, body: { status: 'ok' } });
  mock = createServer((_request, response) => {
    response.setHeader('Content-Type', 'text/html');
    response.end('<!doctype html><title>CORS denial check</title>');
  });
  await new Promise(resolve => mock.listen(0, '127.0.0.1', resolve));
  const outsider = await context.newPage();
  await outsider.goto('http://127.0.0.1:' + mock.address().port);
  const blocked = await outsider.evaluate(async base => {
    try { await fetch(base + '/health/ready', { credentials: 'include' }); return false; }
    catch { return true; }
  }, api);
  expect(blocked).toBe(true);
  await outsider.close();

  await page.goto('/register');
  await page.getByLabel('Display name').fill('Local connection verification');
  await page.getByLabel('Email', { exact: true }).fill(email);
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Register', exact: true }).click();
  await expect(page.getByRole('main').getByRole('status')).toContainText('verification link');
  created = true;

  async function submitToken(path, endpoint, button, fill) {
    await page.goto(path);
    await page.waitForFunction(() => location.hash === '');
    if (fill) await fill();
    const pending = page.waitForRequest(request => request.url().endsWith('/api/' + endpoint) && request.method() === 'POST');
    await page.getByRole('button', { name: button, exact: true }).click();
    const submitted = (await pending).postDataJSON();
    // Assert length only, so a regression never prints a real capability token.
    expect(submitted.token?.length).toBe(43);
  }
  await submitToken(message('verify_email').url, 'auth/verify-email', 'Verify email');
  await expect(page.getByRole('main').getByRole('status')).toContainText('Email verified');

  async function login(secret) {
    await page.goto('/login');
    await page.getByLabel('Email', { exact: true }).fill(email);
    await page.getByLabel('Password', { exact: true }).fill(secret);
    await page.getByRole('button', { name: 'Log in', exact: true }).click();
    await expect(page).toHaveURL(site.origin + '/reader');
  }
  await login(password);
  const cookie = (await context.cookies(site.origin)).find(cookie => cookie.name === 'press_session');
  expect(cookie?.httpOnly).toBe(true);
  expect(cookie?.sameSite).toBe('Lax');
  expect(cookie?.domain).toBe(site.hostname);
  await page.goto('/reader/profile');
  await page.getByLabel('Display name').fill('Verified local connection');
  await page.getByRole('button', { name: 'Save profile', exact: true }).click();
  await expect(page.getByRole('main').getByRole('status')).toContainText('Changes saved');
  await page.reload();
  await expect(page.getByLabel('Display name')).toHaveValue('Verified local connection');

  await page.goto('/forgot-password');
  await page.getByLabel('Email', { exact: true }).fill(email);
  await page.getByRole('button', { name: 'Request reset', exact: true }).click();
  await expect(page.getByRole('main').getByRole('status')).toContainText('reset link');
  await submitToken(message('reset_password').url, 'auth/password-reset/confirm', 'Reset password',
    () => page.getByLabel('Password', { exact: true }).fill(replacement));
  await expect(page.getByRole('main').getByRole('status')).toContainText('Password reset');
  expect((await page.request.get('/api/me')).status()).toBe(401);
  await login(replacement);

  // Invalid invitation capabilities test capture without granting real access.
  const invalid = 'A'.repeat(43);
  await submitToken('/staff-invite#' + invalid, 'staff/invitations/accept', 'Accept staff invitation');
  await expect(page.getByRole('main').getByRole('status')).toContainText('could not be accepted');
  const organisation = randomUUID();
  await submitToken('/organisations/' + organisation + '/invitations/accept#' + invalid,
    'organisations/' + organisation + '/invitations/accept', 'Accept Contributor invitation');
  await expect(page.getByRole('main').getByRole('status')).toContainText('could not be accepted');

  await page.getByRole('button', { name: 'Log out', exact: true }).click();
  await expect(page).toHaveURL(site.origin + '/');
  expect((await page.request.get('/api/me')).status()).toBe(401);
  await login(replacement);
  await page.goto('/reader/profile');
  await page.getByLabel('Password for deletion').fill(replacement);
  await page.getByLabel('Type DELETE MY ACCOUNT').fill('DELETE MY ACCOUNT');
  await page.getByRole('button', { name: 'Delete my account', exact: true }).click();
  await expect(page).toHaveURL(site.origin + '/');
  expect((await page.request.get('/api/me')).status()).toBe(401);
  deleted = true;
  console.info('PASS: actual local browser CORS allow/deny, registration, verification, reset, both invitation token captures, HttpOnly session, CSRF profile persistence, logout and temporary account deletion.');
} catch (error) {
  console.error(String(error.message).replaceAll(password, '[redacted]').replaceAll(replacement, '[redacted]').replace(/[A-Za-z0-9_-]{43,}/g, '[redacted]'));
  process.exitCode = 1;
} finally {
  if (created && !deleted) {
    try {
      const verification = ownMail().find(row => row.message.purpose === 'verify_email');
      if (verification) await page.request.post('/api/auth/verify-email', {
        headers: { Origin: site.origin }, data: { token: new URL(verification.message.url).hash.slice(1) },
      });
      for (const secret of [replacement, password]) {
        const login = await page.request.post('/api/auth/login', { headers: { Origin: site.origin }, data: { email, password: secret } });
        if (!login.ok()) continue;
        const csrf = (await login.json()).csrfToken;
        const removal = await page.request.post('/api/reader/delete', {
          headers: { Origin: site.origin, 'X-CSRF-Token': csrf }, data: { password: secret, confirmation: 'DELETE MY ACCOUNT' },
        });
        deleted = removal.ok();
        if (deleted) break;
      }
    } catch { /* Preserve the original test failure. */ }
    if (!deleted) { console.error('Temporary local account cleanup could not be confirmed.'); process.exitCode = 1; }
  }
  if (deleted) for (const row of ownMail()) rmSync(row.path);
  if (mock) await new Promise(resolve => mock.close(resolve));
  await context.close();
  await browser.close();
}
