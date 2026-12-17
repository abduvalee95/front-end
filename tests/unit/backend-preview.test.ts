import { NextRequest } from 'next/server';
import { afterEach, expect, it, vi } from 'vitest';
import { backendPreviewHeaders } from '@/lib/auth/backend-preview';
import { BINDING_COOKIE, handleAccountRequest, handleGoogleCallback } from '@/lib/auth/account-bff';
import { POST as login } from '@/app/api/auth/login/route';
import { POST as logout } from '@/app/api/auth/logout/route';
import { POST as refresh } from '@/app/api/auth/refresh/route';
import { GET as me } from '@/app/api/auth/me/route';
import { getServerSession } from '@/lib/auth/server-session';

const backend = vi.hoisted(() => 'https://back-end-git-develop-abduvalee95s-projects.vercel.app');
vi.mock('server-only', () => ({}));
vi.mock('@/lib/server-env', () => ({ BACKEND_URL: backend }));
vi.mock('next/headers', () => ({ cookies: async () => ({ get: () => ({ value: 'fake' }) }) }));
vi.mock('@/lib/auth/verify-token', () => ({ verifyAccessToken: async () => ({
  status: 'valid', claims: { session_id: 'session', organization_id: 'org', role: 'ADMIN', sub: 'user' },
}) }));

const preview = {
  VERCEL_ENV: 'preview', VERCEL_GIT_COMMIT_REF: 'develop',
  BACKEND_PREVIEW_ACCESS_SECRET: 'synthetic-backend',
  VERCEL_AUTOMATION_BYPASS_SECRET: 'synthetic-frontend',
};
const header = 'x-vercel-protection-bypass';
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

it('requires the exact develop preview origin, branch, environment and dedicated secret', () => {
  expect(backendPreviewHeaders(backend, preview)).toEqual({ [header]: 'synthetic-backend' });
  for (const url of [backend.replace('https:', 'http:'), backend + '.invalid', backend + '/other', backend + '@other.invalid']) {
    expect(backendPreviewHeaders(url, preview)).toEqual({});
  }
  for (const overrides of [
    { VERCEL_ENV: 'production' }, { VERCEL_ENV: undefined }, { VERCEL_GIT_COMMIT_REF: 'main' },
    { VERCEL_GIT_COMMIT_REF: undefined }, { BACKEND_PREVIEW_ACCESS_SECRET: undefined },
    { BACKEND_PREVIEW_ACCESS_SECRET: ' ' },
  ]) expect(backendPreviewHeaders(backend, { ...preview, ...overrides })).toEqual({});
});

it('authenticates backend calls without following redirects or exposing the header to the browser', async () => {
  const origin = 'https://app.example.com';
  for (const [key, value] of Object.entries(preview)) vi.stubEnv(key, value);
  vi.stubEnv('AUTH_APP_URL', origin);
  vi.stubEnv('AUTH_BFF_SECRET', 's'.repeat(40));
  const upstream = vi.fn<typeof fetch>().mockImplementation(async () => Response.json({}, { status: 401 }));
  vi.stubGlobal('fetch', upstream);
  const csrf = 'c'.repeat(43);
  const request = (path: string, body?: object) => new NextRequest(origin + '/api/auth/' + path, {
    method: body ? 'POST' : 'GET',
    headers: { Origin: origin, 'Content-Type': 'application/json', 'X-CSRF-Token': csrf, [header]: 'untrusted',
      Cookie: `auth_csrf=${csrf}; access_token=access; refresh_token=refresh; ${BINDING_COOKIE}=${csrf}` },
    body: JSON.stringify(body),
  });
  const responses = [
    await login(request('login', { phone: '+996700000001', password: 'fake' })),
    await me(request('me')),
    await refresh(request('refresh', {})),
    await logout(request('logout', {})),
    await handleAccountRequest(request('accounts/google/start', {}), ['google', 'start']),
    await handleGoogleCallback(request('google/callback?code=test&state=' + csrf)),
  ];
  await getServerSession();
  expect(upstream.mock.calls.map(([url]) => url)).toEqual([
    'login', 'me', 'refresh', 'logout', 'accounts/google/start', 'accounts/google/callback', 'me',
  ].map(path => backend + '/api/auth/' + path));
  for (const [, init] of upstream.mock.calls) {
    expect(init?.redirect).toBe('error');
    expect(new Headers(init?.headers).get(header)).toBe(preview.BACKEND_PREVIEW_ACCESS_SECRET);
  }
  for (const response of responses) expect(response.headers.has(header)).toBe(false);
});

it('restricts test registration to protected develop and rejects role injection', async () => {
  const origin = 'https://app.example.com';
  const token = 'c'.repeat(43);
  const upstream = vi.fn().mockResolvedValue(Response.json({ success: true, password: 'ignored' }));
  vi.stubGlobal('fetch', upstream);
  vi.stubEnv('AUTH_BFF_SECRET', 'a'.repeat(40));
  vi.stubEnv('AUTH_APP_URL', origin);
  for (const [key, value] of Object.entries(preview)) vi.stubEnv(key, value);
  const register = (extra = {}) => handleAccountRequest(new NextRequest(origin + '/api/auth/accounts/register-test', {
    method: 'POST', headers: { Origin: origin, 'Content-Type': 'application/json', 'X-CSRF-Token': token, Cookie: 'auth_csrf=' + token },
    body: JSON.stringify({ name: 'Test center', full_name: 'Test Admin', phone: '+12025550155', password: 'a'.repeat(16), ...extra }),
  }), ['register-test']);
  vi.stubEnv('VERCEL_ENV', 'production');
  expect((await register()).status).toBe(404);
  vi.stubEnv('VERCEL_ENV', 'preview');
  vi.stubEnv('VERCEL_GIT_COMMIT_REF', 'other');
  expect((await register()).status).toBe(404);
  vi.stubEnv('VERCEL_GIT_COMMIT_REF', 'develop');
  expect((await register({ role: 'SUPER_ADMIN' })).status).toBe(400);
  expect((await register({ password: 'é'.repeat(37) })).status).toBe(400);
  expect(upstream).not.toHaveBeenCalled();
  expect(await (await register()).json()).toEqual({ success: true });
  expect(upstream.mock.calls[0][0]).toBe(backend + '/api/auth/accounts/register-test');
});

it('redirects develop auth pages to the branch origin and keeps foreign POSTs forbidden', async () => {
  for (const [key, value] of Object.entries(preview)) vi.stubEnv(key, value);
  const origin = 'https://front-end-git-develop-abduvalee95s-projects.vercel.app';
  vi.stubEnv('AUTH_APP_URL', origin);
  const middleware = (await import('@/middleware')).default;
  for (const path of ['/login?next=/onboarding', '/register']) {
    const response = await middleware(new NextRequest('https://deployment.vercel.app' + path));
    expect(response.headers.get('location')).toBe(origin + path);
    expect((await middleware(new NextRequest(origin + path))).headers.has('location')).toBe(false);
  }
  const token = 'c'.repeat(43);
  const response = await login(new NextRequest(origin + '/api/auth/login', {
    method: 'POST', headers: { Origin: 'https://deployment.vercel.app', 'X-CSRF-Token': token, Cookie: 'auth_csrf=' + token },
  }));
  expect(response.status).toBe(403);
});

it('loads protected dashboard data without forwarding cookies, spoofed headers or redirects', async () => {
  for (const [key, value] of Object.entries(preview)) vi.stubEnv(key, value);
  const middleware = (await import('@/middleware')).default;
  const upstream = vi.fn().mockResolvedValue(Response.json({ total: 1 }, {
    headers: { 'Set-Cookie': 'bad=1', [header]: 'private' },
  }));
  vi.stubGlobal('fetch', upstream);
  const request = (path: string) => new NextRequest('https://app.example.com/api/proxy/' + path, {
    headers: { cookie: 'access_token=verified; other=private', Authorization: 'Bearer forged', [header]: 'forged', 'X-Auth-BFF-Secret': 'forged' },
  });
  expect((await middleware(request('auth/login'))).status).toBe(404);
  const response = await middleware(request('dashboard/summary?month=1'));
  expect(upstream).toHaveBeenCalledTimes(1);
  const [url, options] = upstream.mock.calls[0];
  expect(String(url)).toBe(backend + '/api/dashboard/summary?month=1');
  expect(options.redirect).toBe('error');
  expect(options.headers.get(header)).toBe('synthetic-backend');
  expect(options.headers.get('authorization')).toBe('Bearer verified');
  expect(options.headers.has('cookie')).toBe(false);
  expect(options.headers.has('x-auth-bff-secret')).toBe(false);
  expect(response.headers.has('set-cookie')).toBe(false);
  expect(response.headers.has(header)).toBe(false);
  expect(await response.json()).toEqual({ total: 1 });
});

it('does not misreport a deployment protection page as invalid phone credentials', async () => {
  const origin = 'https://app.example.com';
  vi.stubEnv('AUTH_APP_URL', origin);
  const token = 'c'.repeat(43);
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('<html>Protected</html>', { status: 401 })));
  const response = await login(new NextRequest(origin + '/api/auth/login', {
    method: 'POST', headers: { Origin: origin, 'X-CSRF-Token': token, Cookie: 'auth_csrf=' + token },
    body: JSON.stringify({ phone: '+12025550155', password: 'test-password' }),
  }));
  expect(response.status).toBe(502);
});
