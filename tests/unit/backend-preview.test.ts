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
