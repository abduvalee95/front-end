// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { I18nProvider } from '@/i18n';
import { TestCenterRegistration } from '@/components/auth/TestCenterRegistration';
import { authRequest } from '@/lib/auth/account-client';
import messages from '../../messages/en.json';

vi.mock('@/components/language-switcher', () => ({ LanguageSwitcher: () => null }));
vi.mock('@/lib/auth/account-client', () => ({ authRequest: vi.fn() }));
vi.mock('@/lib/auth/silent-refresh', () => ({ silentRefreshManager: {} }));
afterEach(cleanup);

it('validates trimmed names, phone and UTF-8 password size before submitting and linking to phone login', async () => {
  vi.mocked(authRequest).mockResolvedValue({ success: true });
  render(<I18nProvider locale="en" messages={messages}><TestCenterRegistration emailEnabled={false} /></I18nProvider>);
  const field = (id: string, value: string) => fireEvent.change(document.getElementById(id)!, { target: { value } });
  const submit = () => fireEvent.submit(document.querySelector('form')!);
  field('name', ' A ');
  field('full_name', ' Admin Test ');
  field('phone', '000');
  field('password', 'short');
  submit();
  expect(screen.getByRole('alert').textContent).toBe(messages.auth_live.test_center_names);
  field('name', ' Test Center ');
  submit();
  expect(screen.getByRole('alert').textContent).toBe(messages.auth_design.invalid_phone);
  field('phone', '555 00 00 00');
  submit();
  expect(screen.getByRole('alert').textContent).toBe(messages.auth_live.test_center_password);
  field('password', 'я'.repeat(37));
  submit();
  expect(authRequest).not.toHaveBeenCalled();
  field('password', 'я'.repeat(36));
  submit();
  await screen.findByText(messages.auth_live.test_center_success);
  expect(authRequest).toHaveBeenCalledWith('/api/auth/accounts/register-test', {
    method: 'POST', body: JSON.stringify({ name: 'Test Center', full_name: 'Admin Test', phone: '+996555000000', password: 'я'.repeat(36) }),
  });
  expect(screen.getByText(messages.auth_design.back_login).getAttribute('href')).toBe('/login#phone');
});
