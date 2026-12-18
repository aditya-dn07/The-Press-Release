import 'server-only';
import { apiOrigin } from './public-api';
import { gatewayHeaders, hostedClientAddress } from './hosted-gateway';
import { serverApiSignal } from './server-api-headers';
import { returnPath } from './reader-client';
import { mfaFormCookie, openMfaForm, sealMfaForm, type MfaFormState } from './mfa-form-state';

const signIn = { 'auth/login': '/login', 'auth/staff-login': '/admin/login' } as const;
const authPages: Record<string, string> = {
  ...signIn, 'auth/register': '/register', 'auth/verification/resend': '/register',
  'auth/password-reset/request': '/forgot-password', 'auth/password-reset/confirm': '/reset-password',
  'auth/verify-email': '/verify-email',
};
const accountForms = {
  'reader/profile': 'PATCH', 'reader/preferences': 'PATCH', 'reader/export': 'POST',
  'reader/delete': 'POST', 'reader/sessions/revoke-others': 'POST', 'auth/logout': 'POST',
} as const;
const sessionPath = /^auth\/sessions\/[0-9a-f-]{36}$/;
const mfaPath = /^auth\/mfa\/(?:enrol\/(?:begin|confirm)|verify)$/;
const redirectResult = (page: string, result: string) => {
  const url = new URL(page, 'https://forms.invalid');
  url.searchParams.set('result', result);
  return url.pathname + url.search;
};

async function readForm(request: Request) {
  const reader = request.body?.getReader();
  if (!reader) return new URLSearchParams();
  let size = 0;
  const decoder = new TextDecoder('utf-8', { fatal: true });
  let text = '';
  while (true) {
    const { done, value } = await reader.read();
    if (done) return new URLSearchParams(text + decoder.decode());
    size += value.byteLength;
    if (size > 64 * 1024) {
      await reader.cancel();
      throw new Error('Form too large');
    }
    text += decoder.decode(value, { stream: true });
  }
}

export async function nativeForm(request: Request, path: string) {
  const auth = Object.hasOwn(authPages, path), session = sessionPath.test(path);
  const account = Object.hasOwn(accountForms, path) || session;
  const mfa = mfaPath.test(path);
  if (!auth && !account && !mfa && path !== 'contact') return new Response(null, { status: 415 });
  const init = new Headers({ 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer' });
  const go = (location: string) => {
    init.set('Location', location);
    return new Response(null, { status: 303, headers: init });
  };
  let form: URLSearchParams;
  try { form = await readForm(request); }
  catch { return new Response(null, { status: 400, headers: init }); }

  const field = (name: string) => form.get(name) ?? '';
  const login = Object.hasOwn(signIn, path);
  const publisher = path === 'auth/login' && field('entry') === 'publisher';
  const publisherRegistration = (path === 'auth/register' || path === 'auth/verification/resend') && field('entry') === 'publisher';
  const staff = path === 'auth/staff-login';
  const accountPage = path === 'reader/preferences' ? '/reader/preferences' : '/reader/profile';
  const authPage = publisher ? '/publisher/login' : publisherRegistration ? '/publisher/register' : authPages[path];
  const page = auth ? authPage : mfa ? '/staff/mfa' : account ? accountPage : '/contact';
  const prefix = staff ? 'admin-' : publisher ? 'publisher-' : '';
  const target = returnPath(field('returnTo'));
  const save = field('save');
  const fallback = new URL(page, 'https://forms.invalid');
  if (mfa) fallback.searchParams.set('returnTo', workspacePath(target,'/admin'));
  if (login && field('returnTo') && target !== '/reader') fallback.searchParams.set('returnTo', target);
  if (login && /^[a-z0-9-]{1,160}$/.test(save) && target === '/press-releases/' + save) fallback.searchParams.set('save', save);
  const feedback = (result: string) => go(redirectResult(fallback.pathname + fallback.search, result));
  const signal = serverApiSignal(12000);
  const origin = request.headers.get('origin')!;
  const call = (destination: string, method: string, data?: object, cookie = request.headers.get('cookie') ?? '', csrf = '') => {
    const headers = new Headers({ Origin: origin });
    if (cookie) headers.set('Cookie', cookie);
    if (csrf) headers.set('X-CSRF-Token', csrf);
    if (data) headers.set('Content-Type', 'application/json');
    if (process.env.VERCEL === '1') {
      const client = hostedClientAddress(request.headers);
      if (!client) throw new Error('Gateway unavailable');
      for (const [key, value] of Object.entries(gatewayHeaders(method, '/' + destination, client))) headers.set(key, value);
    }
    return fetch(apiOrigin() + '/' + destination, { method, headers, body: data ? JSON.stringify(data) : undefined, cache: 'no-store', redirect: 'error', signal });
  };

  const credentials = { email: field(prefix + 'email').trim(), password: field(prefix + 'password') };
  const csrf = field('_csrf');
  function flash(state: MfaFormState) {
    if(!csrf)return;
    init.append('Set-Cookie',mfaFormCookie+'='+sealMfaForm(state,csrf)+'; Path=/staff/mfa; Max-Age=120; HttpOnly; SameSite=Strict'+(new URL(request.url).protocol==='https:'?'; Secure':''));
  }
  let data: object = {};
  switch (path) {
    case 'auth/login': case 'auth/staff-login': data = credentials; break;
    case 'auth/register': data = { ...credentials, name: field('name'), newsletter: form.has('newsletter') }; break;
    case 'auth/verification/resend': case 'auth/password-reset/request': data = { email: field('email').trim() }; break;
    case 'auth/verify-email': data = { token: field('token').trim() }; break;
    case 'auth/password-reset/confirm': data = { token: field('token').trim(), newPassword: field('password') }; break;
    case 'reader/profile': data = { name: field('name'), region: field('region') || null }; break;
    case 'reader/preferences': data = { topics: form.getAll('topics'), alertFrequency: field('alertFrequency'), newsletterOptIn: form.has('newsletterOptIn') }; break;
    case 'reader/export': data = { password: field('password') }; break;
    case 'reader/delete': data = { password: field('password'), confirmation: field('confirmation') }; break;
    case 'auth/mfa/enrol/confirm': data = { code: field('code') }; break;
    case 'auth/mfa/verify': data = form.has('backup') ? { backupCode: field('code') } : { code: field('code') }; break;
    case 'contact': data = { name: field('name'), email: field('email').trim(), message: field('message'), website: field('website'), consent: form.has('consent') }; break;
  }
  try {
    const method = session ? 'DELETE' : accountForms[path as keyof typeof accountForms] ?? 'POST';
    const upstream = await call(path, method, data, undefined, account || mfa ? csrf : '');
    if (!upstream.ok) {
      if (mfa && upstream.status===401) return go('/admin/login?returnTo=%2Fadmin');
      if (path==='auth/mfa/enrol/confirm') {
        const {uri}=openMfaForm(field('_setup'),csrf);
        if(uri)flash({uri});
      }
      if (upstream.status === 401 && account && path !== 'reader/export' && path !== 'reader/delete')
        return go('/login?returnTo=' + encodeURIComponent(accountPage));
      return feedback(upstream.status === 400 ? 'invalid' : upstream.status === 401 ? 'credentials' : upstream.status === 403 ? 'forbidden' : upstream.status === 429 ? 'limited' : 'unavailable');
    }
    if (path === 'auth/mfa/enrol/begin') {
      flash({uri:(await upstream.json()).otpauthUri});
      return go(fallback.pathname + fallback.search);
    }
    if (path === 'auth/mfa/enrol/confirm') {
      flash({codes:(await upstream.json()).backupCodes});
      return go(fallback.pathname + fallback.search);
    }
    if (path === 'auth/mfa/verify') {
      const cookie=upstream.headers.get('set-cookie');
      if(!cookie)return feedback('unavailable');
      init.append('Set-Cookie',cookie);
      return go(workspacePath(target,'/admin'));
    }
    if (login) {
      const cookie = upstream.headers.get('set-cookie');
      if (!cookie) return feedback('unavailable');
      const newCookie = cookie.split(';', 1)[0];
      const me = await call('me', 'GET', undefined, newCookie);
      if (!me.ok) return feedback('unavailable');
      const actor = await me.json() as { csrfToken: string; session?: { restricted?: boolean } };
      init.set('Set-Cookie', cookie);
      if (actor.session?.restricted) return go('/staff/mfa?returnTo=' + encodeURIComponent(workspacePath(target, '/admin')));
      if (publisher || staff) return go(workspacePath(target, staff ? '/admin' : '/publisher'));
      if (/^[a-z0-9-]{1,160}$/.test(save) && target === '/press-releases/' + save) {
        try { await call('reader/saved/' + save, 'PUT', {}, newCookie, actor.csrfToken); } catch { /* The article remains available. */ }
      }
      return go(target);
    }
    const cookie = upstream.headers.get('set-cookie');
    if (cookie) init.set('Set-Cookie', cookie);
    if (path === 'reader/export') {
      init.set('Content-Type', 'application/json');
      init.set('Content-Disposition', 'attachment; filename="reader-data.json"');
      init.set('X-Content-Type-Options', 'nosniff');
      return new Response(upstream.body, { headers: init });
    }
    if (path === 'reader/delete' || path === 'auth/logout' || (session && cookie)) return go('/');
    return feedback(path === 'contact' ? 'sent' : account ? 'saved' : path === 'auth/verification/resend' ? 'resent' : 'accepted');
  } catch {
    return feedback('unavailable');
  }
}

function workspacePath(target: string, root: string) {
  const { pathname } = new URL(target, 'https://forms.invalid');
  return pathname !== root + '/login' && pathname !== root + '/login/' && (pathname === root || pathname.startsWith(root + '/')) ? target : root;
}
