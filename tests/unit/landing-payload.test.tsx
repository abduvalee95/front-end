import type { ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it, vi } from 'vitest';
import RootLayout from '@/app/layout';
import Page from '@/app/page';
import { LOCALES } from '@/i18n/routing';

const request = vi.hoisted(() => ({ locale: 'ru', scopes: [] as string[] }));
vi.mock('next/headers', () => ({
  cookies: async () => ({ get: () => ({ value: request.locale }) }),
}));
vi.mock('next/font/google', () => ({ Inter: () => ({ variable: 'inter' }) }));
vi.mock('@/components/providers', () => ({ Providers: ({ children }: { children: ReactNode }) => children }));
vi.mock('sonner', () => ({ Toaster: () => null }));
vi.mock('@/i18n/index', () => ({
  I18nProvider: ({ messages, children }: { messages: Record<string, unknown>; children: ReactNode }) => {
    request.scopes.push(...Object.keys(messages));
    return children;
  },
}));

it.each(LOCALES)('only sends public translation groups on the %s homepage', async locale => {
  request.locale = locale;
  request.scopes.length = 0;
  renderToStaticMarkup(await RootLayout({ children: await Page() }));
  expect(request.scopes.sort()).toEqual(['errors', 'notFound']);
});

it.each(LOCALES)('retains the full %s dictionary for internal pages', async locale => {
  request.locale = locale;
  request.scopes.length = 0;
  const { FullI18nProvider } = await import('@/i18n/server');
  const dictionary = (await import(`../../messages/${locale}.json`)).default;
  renderToStaticMarkup(await FullI18nProvider({ children: null }));
  expect(request.scopes.sort()).toEqual(Object.keys(dictionary).sort());
});
