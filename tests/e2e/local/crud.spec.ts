import { expect, test, type BrowserContext } from '@playwright/test';
import { SignJWT } from 'jose';

test.use({ serviceWorkers: 'block' });

async function mockCenter(context: BrowserContext, baseURL: string | undefined, role: 'ADMIN' | 'MANAGER' | 'TEACHER') {
  const secret = process.env.JWT_ACCESS_SECRET;
  test.skip(!secret, 'Requires a matching local JWT_ACCESS_SECRET');
  const origin = new URL(baseURL!).origin;
  expect(new URL(origin).hostname).toMatch(/^(localhost|127\.0\.0\.1)$/);
  const user = {
    id: 'local-operator', full_name: 'Local Operator', email: 'operator@example.test', role,
    organization_id: '1ade4cc3-7a96-4a12-a58d-4c45bcb4cf53', organization_name: 'Local Center', is_active: true,
  };
  const token = await new SignJWT({ sub: user.id, role, organization_id: user.organization_id })
    .setProtectedHeader({ alg: 'HS256' }).setIssuedAt().setExpirationTime('5m')
    .sign(new TextEncoder().encode(secret));
  const csrfToken = 'c'.repeat(43);
  await context.addCookies([
    { name: 'NEXT_LOCALE', value: 'en', url: origin },
    { name: 'access_token', value: token, url: origin, httpOnly: true },
    { name: 'auth_csrf', value: csrfToken, url: origin, httpOnly: true },
  ]);

  const student = {
    id: 's1', name: 'Example Student', phone: '+996555000001', parent: 'Example Parent',
    parent_phone: '+996555000002', address: 'Example', status: 'ACTIVE', created_at: new Date().toISOString(),
  };
  const meta = { total: 1, page: 1, limit: 25, pages: 1 };
  const writes: { method: string; path: string; body: Record<string, unknown> }[] = [];
  await context.route('**/*', route => {
    const request = route.request();
    const url = new URL(request.url());
    if (url.origin !== origin) return route.abort();
    const path = url.pathname;
    if (!path.startsWith('/api/')) return route.continue();
    const method = request.method();
    if (method !== 'GET') {
      writes.push({ method, path, body: request.postDataJSON() });
      if (method === 'POST' && path === '/api/proxy/student') {
        return route.fulfill({ status: 201, json: { student: { ...student, ...writes[0].body, id: 's2' } } });
      }
      if (method === 'PATCH' && path === '/api/proxy/teachers/t1') {
        return route.fulfill({ json: { id: 't1', ...request.postDataJSON() } });
      }
      if (method === 'PATCH' && path === '/api/proxy/teachers/t1/status') {
        return route.fulfill({ json: { message: 'OK' } });
      }
      return route.abort();
    }
    if (path === '/api/auth/me') return route.fulfill({ json: { user } });
    if (path === '/api/auth/csrf') return route.fulfill({ json: { csrfToken } });
    if (path === '/api/proxy/student/s1/detail') {
      return route.fulfill({ json: { ...student, enrollments: [], expected_monthly_fee: '0' } });
    }
    if (path === '/api/proxy/student') return route.fulfill({ json: { items: [student], meta } });
    if (path === '/api/proxy/teachers') {
      const teacher = {
        id: 't1', full_name: 'Example Teacher', email: 't@example.test', phone: '+996555000009',
        status: 'ACTIVE', salary_type: 'FIXED', subjects: ['Math'], created_at: new Date().toISOString(),
      };
      return route.fulfill({ json: { teachers: [teacher], pagination: meta } });
    }
    return route.fulfill({ json: [] });
  });
  return writes;
}

for (const role of ['MANAGER', 'ADMIN'] as const) {
  test(role + ' student row permissions', async ({ page, context, baseURL }) => {
    await mockCenter(context, baseURL, role);
    await page.goto('/students');
    const row = page.getByRole('row').filter({ hasText: 'Example Student' });
    await row.hover();
    await expect(row.getByRole('button', { name: 'Edit Student' })).toBeVisible();
    const remove = row.getByRole('button', { name: 'Delete Student' });
    if (role === 'ADMIN') await expect(remove).toBeVisible();
    else await expect(remove).toHaveCount(0);
  });
}

test('student creation without address or group sends only the student POST', async ({ page, context, baseURL }) => {
  const writes = await mockCenter(context, baseURL, 'ADMIN');
  await page.goto('/students');
  await page.getByRole('button', { name: 'Add Student' }).first().click();
  const dialog = page.getByRole('dialog').last();
  await dialog.locator('#name').fill('New Student');
  await dialog.locator('#phone').fill('+996555000003');
  await dialog.locator('button[type="submit"]').click();
  await expect(dialog).toBeHidden();
  expect(writes).toEqual([{
    method: 'POST', path: '/api/proxy/student',
    body: expect.objectContaining({ name: 'New Student', phone: '+996555000003' }),
  }]);
  expect(writes[0].body).not.toHaveProperty('groupId');
});

test('invalid teacher phone shows validation without a write', async ({ page, context, baseURL }) => {
  const writes = await mockCenter(context, baseURL, 'ADMIN');
  await page.goto('/teachers');
  await page.getByRole('button', { name: 'Add Teacher' }).first().click();
  const dialog = page.getByRole('dialog').last();
  await dialog.locator('input[name="phone"]').fill('123');
  await dialog.locator('button[type="submit"]').click();
  await expect(dialog.getByText(/Enter an international number/)).toBeVisible();
  expect(writes).toEqual([]);
});

test('second child reuses only the parent contact and creates a distinct student', async ({ page, context, baseURL }) => {
  const writes = await mockCenter(context, baseURL, 'ADMIN');
  await page.goto('/students/s1');
  await page.getByRole('button', { name: 'Add another child' }).click();
  const form = page.getByRole('dialog');
  await expect(form.locator('#parent')).toHaveValue('Example Parent');
  await expect(form.locator('#parent_phone')).toHaveValue('+996555000002');
  for (const field of ['name', 'phone', 'address']) await expect(form.locator('#' + field)).toHaveValue('');
  await form.locator('#name').fill('Second Student');
  await form.locator('#phone').fill('+996555000003');
  await form.locator('button[type="submit"]').click();
  await expect(form).toBeHidden();
  expect(writes).toEqual([{
    method: 'POST', path: '/api/proxy/student',
    body: {
      name: 'Second Student', phone: '+996555000003', status: 'ACTIVE',
      parent: 'Example Parent', parent_phone: '+996555000002',
    },
  }]);
});

test('teacher can read a student without write controls or payment requests', async ({ page, context, baseURL }) => {
  await mockCenter(context, baseURL, 'TEACHER');
  const payments: string[] = [];
  page.on('request', req => {
    if (new URL(req.url()).pathname.startsWith('/api/proxy/payment')) payments.push(req.url());
  });
  await page.goto('/students/s1');
  await expect(page.getByRole('heading', { name: 'Example Student' })).toBeVisible();
  await expect(page.getByRole('button', { name: /Add another child|Edit Student|Add Payment/ })).toHaveCount(0);
  expect(payments).toEqual([]);
});

test('manager can confirm status from a teacher profile without delete access', async ({ page, context, baseURL }) => {
  const writes = await mockCenter(context, baseURL, 'MANAGER');
  await page.goto('/teachers');
  await page.getByRole('row').filter({ hasText: 'Example Teacher' }).getByRole('button', { name: 'Actions' }).click();
  await page.getByRole('menuitem', { name: 'View Profile' }).click();
  const sheet = page.getByRole('dialog');
  await expect(sheet.getByRole('button', { name: 'Delete Teacher' })).toHaveCount(0);
  await sheet.getByRole('button', { name: 'Deactivate', exact: true }).click();
  expect(writes).toEqual([]);
  await page.getByRole('button', { name: 'Yes, Deactivate' }).click();
  await expect.poll(() => writes).toEqual([{
    method: 'PATCH', path: '/api/proxy/teachers/t1/status', body: { status: 'INACTIVE' },
  }]);
});

test('teacher edit normalizes the phone and keeps unlisted subjects without recreating them', async ({ page, context, baseURL }) => {
  const writes = await mockCenter(context, baseURL, 'ADMIN');
  await page.goto('/teachers');
  await page.getByRole('row').filter({ hasText: 'Example Teacher' }).getByRole('button', { name: 'Actions' }).click();
  await page.getByRole('menuitem', { name: /Edit/ }).click();
  const form = page.locator('#edit-teacher-form');
  await form.locator('[name="phone"]').fill('+998 90 123 45 67');
  await page.locator('button[form="edit-teacher-form"]').click();
  await expect(form).toBeHidden();
  expect(writes).toEqual([{
    method: 'PATCH', path: '/api/proxy/teachers/t1',
    body: expect.objectContaining({ phone: '+998901234567', subjects: ['Math'] }),
  }]);
});
