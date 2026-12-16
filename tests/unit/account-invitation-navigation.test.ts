import { afterEach, expect, it, vi } from 'vitest';
import InvitationsLayout from '@/app/(dashboard)/invitations/layout';
import { accountEmailEnabled } from '@/lib/auth/account-email';
import { navItemsForRole } from '@/lib/nav-config';

vi.mock('server-only', () => ({}));
vi.mock('next/navigation', () => ({
  redirect: (path: string) => { throw new Error('redirect ' + path); },
}));

afterEach(() => { vi.unstubAllEnvs(); });

it('hides the invitation sender and redirects direct visits when email is disabled', () => {
  vi.stubEnv('ACCOUNT_EMAIL_ENABLED', 'false');
  const items = navItemsForRole('ADMIN', accountEmailEnabled());
  expect(items.map(item => item.key)).not.toContain('invitations');
  expect(items.map(item => item.key)).toContain('settings');
  expect(() => InvitationsLayout({ children: 'send' })).toThrow('redirect /dashboard');
});

it('keeps invitations available to admins by default', () => {
  vi.stubEnv('ACCOUNT_EMAIL_ENABLED', undefined);
  const enabled = accountEmailEnabled();
  expect(navItemsForRole('ADMIN', enabled).map(item => item.key)).toContain('invitations');
  expect(navItemsForRole('MANAGER', enabled).map(item => item.key)).not.toContain('invitations');
  expect(InvitationsLayout({ children: 'send' })).toBe('send');
});
