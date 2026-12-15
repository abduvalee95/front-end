import { cookies } from 'next/headers';
import { LOCALES, DEFAULT_LOCALE, type Locale } from '@/i18n/routing';

export async function getPageLocale(): Promise<Locale> {
  const raw = (await cookies()).get('NEXT_LOCALE')?.value;
  return LOCALES.find(locale => locale === raw) ?? DEFAULT_LOCALE;
}
