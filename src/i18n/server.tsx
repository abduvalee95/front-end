import { cache, type ReactNode } from 'react';
import { getPageLocale } from '@/lib/page-locale';
import { I18nProvider } from './index';

export const getPageMessages = cache(async () => {
  const locale = await getPageLocale();
  const messages: typeof import('../../messages/ru.json') =
    (await import(`../../messages/${locale}.json`)).default;
  return { locale, messages };
});

export async function FullI18nProvider({ children }: { children: ReactNode }) {
  const { locale, messages } = await getPageMessages();
  return (
    <I18nProvider locale={locale} messages={messages}>
      {children}
    </I18nProvider>
  );
}
