// The CI database is discarded with the job. Preview runs require explicit opt-in.
import assert from 'node:assert/strict';
import { randomInt, randomUUID } from 'node:crypto';
import { chromium } from '@playwright/test';

const preview = process.argv.includes('--preview');
const base = preview ? 'https://front-end-git-develop-abduvalee95s-projects.vercel.app' : 'http://localhost:3000';
const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  page.setDefaultTimeout(90_000);
  page.on('requestfailed', request => {
    const path = new URL(request.url()).pathname;
    if (path.startsWith('/api/')) console.warn(path, request.failure()?.errorText);
  });
  if (preview) {
    assert(process.env.PREVIEW_COOKIE, 'A Vercel automation session is required');
    await page.context().addCookies([{ name: '_vercel_jwt', value: process.env.PREVIEW_COOKIE, url: base, secure: true, httpOnly: true }]);
  }
  const phone = '+1999' + randomInt(1000000, 10000000);
  const password = randomUUID();
  const failures = [];
  page.on('response', response => {
    const url = new URL(response.url());
    if (url.origin === base && url.pathname.startsWith('/api/proxy/') && response.status() >= 400) {
      failures.push([url.pathname, response.status()]);
    }
  });
  const dashboardData = () => Promise.all([
    'dashboard/summary', 'organizations/settings', 'dashboard/analytics/payments-by-day',
    'dashboard/analytics/payments-by-method', 'dashboard/analytics/leads-by-status',
  ].map(async path => {
    const response = await page.waitForResponse(r => new URL(r.url()).pathname === '/api/proxy/' + path);
    console.log(path, response.status());
    assert.equal(response.status(), 200);
    assert(await response.json());
  }));
  for (const path of ['register', 'login']) {
    await page.goto(base + '/' + path, { timeout: 90_000 });
    assert.equal(new URL(page.url()).origin, base);
    await page.locator('#phone').waitFor();
    if (path === 'register') {
      await page.fill('#name', 'Develop E2E ' + randomUUID());
      await page.fill('#full_name', 'Test Admin');
    }
    await page.fill('#phone', phone);
    await page.fill('#password', password);
    const endpoint = path === 'register' ? 'accounts/register-test' : 'login';
    const reply = page.waitForResponse(r => r.url() === base + '/api/auth/' + endpoint);
    const loaded = path === 'login' ? dashboardData() : null;
    await page.click('form button[type=submit]');
    const response = await reply;
    console.log(path, response.status());
    assert(response.ok());
    await loaded;
    if (path === 'register') await page.locator('#name').waitFor({ state: 'detached' });
  }
  await page.waitForURL(base + '/dashboard**');
  await Promise.all([dashboardData(), page.reload()]);
  assert.equal(new URL(page.url()).pathname, '/dashboard');
  const statuses = await page.evaluate(async () => {
    const csrf = (await (await fetch('/api/auth/csrf')).json()).csrfToken;
    const result = [];
    for (const action of ['me', 'refresh', 'me', 'logout', 'me']) {
      const r = await fetch('/api/auth/' + action, action === 'me' ? {} : {
        method: 'POST', headers: { 'X-CSRF-Token': csrf },
      });
      result.push(r.status);
    }
    return result;
  });
  console.log('me, refresh, me, logout, me', statuses);
  assert.deepEqual(statuses, [200, 200, 200, 200, 401]);
  assert.deepEqual(failures, []);
} finally {
  await browser.close();
}
