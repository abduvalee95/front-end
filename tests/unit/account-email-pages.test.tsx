import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, expect, it, vi } from 'vitest';
import LoginPage from '@/app/(auth)/login/page';
import RegisterPage from '@/app/(auth)/register/page';
import ForgotPasswordPage from '@/app/(auth)/forgot-password/page';
import ResetPasswordPage from '@/app/(auth)/reset-password/page';
import VerifyEmailPage from '@/app/(auth)/verify-email/page';
import { I18nProvider } from '@/i18n';
import messages from '../../messages/en.json';

vi.mock('server-only', () => ({}));
vi.mock('next/navigation', () => ({
  redirect: (path: string) => { throw new Error('redirect ' + path); },
  useSearchParams: () => new URLSearchParams(),
  useRouter: () => ({}),
}));
vi.mock('@/components/language-switcher', () => ({ LanguageSwitcher: () => null }));
vi.mock('@/hooks/useAuth', () => ({ useAuth: () => ({ isLoading: false }) }));
vi.mock('@/lib/auth/silent-refresh', () => ({ silentRefreshManager: {} }));
vi.mock('@tanstack/react-query', () => ({ useQueryClient: () => ({}) }));

const emailPages = [RegisterPage, ForgotPasswordPage, ResetPasswordPage, VerifyEmailPage];
function loginHtml() {
  return renderToStaticMarkup(<I18nProvider locale="en" messages={messages}><LoginPage /></I18nProvider>);
}

afterEach(() => { vi.unstubAllEnvs(); });

it('offers Google and phone only when account email is explicitly disabled', () => {
  vi.stubEnv('ACCOUNT_EMAIL_ENABLED', 'false');
  const html = loginHtml();
  expect(html).toContain(messages.auth_design.google);
  expect(html).toContain('type="tel"');
  expect(html).not.toMatch(/type="email"|href="\/(register|forgot-password)"/);
  expect(html).not.toContain(messages.auth_design.choose_method);
  for (const page of emailPages) expect(page).toThrow('redirect /login');
});

it.each([undefined, 'true'])('keeps email available with ACCOUNT_EMAIL_ENABLED=%s', flag => {
  vi.stubEnv('ACCOUNT_EMAIL_ENABLED', flag);
  const html = loginHtml();
  expect(html).toContain('type="email"');
  expect(html).toContain('href="/register"');
  expect(html).toContain('href="/forgot-password"');
  for (const page of emailPages) expect(page).not.toThrow();
});
