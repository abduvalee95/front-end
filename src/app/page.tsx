import type { Metadata } from 'next';
import { LandingPageContent } from '@/components/landing/LandingPageContent';
import { getPageMessages } from '@/i18n/server';
import { siteUrl } from '@/lib/seo';

import type { Locale } from '@/i18n/routing';

const titles = {
  uz: 'O‘quv markazlari uchun CRM va LMS tizimi | Bilim Nuru',
  ru: 'CRM и LMS для учебных центров | Bilim Nuru',
  en: 'CRM and LMS for learning centers | Bilim Nuru',
  kg: 'Окуу борборлору үчүн CRM жана LMS | Bilim Nuru',
} satisfies Record<Locale, string>;

export async function generateMetadata(): Promise<Metadata> {
  const { locale, messages: { landing } } = await getPageMessages();
  const title = titles[locale];
  const description = landing.hero_desc;
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: siteUrl },
    openGraph: {
      type: 'website',
      siteName: 'Bilim Nuru',
      url: siteUrl,
      title,
      description,
    },
    twitter: { card: 'summary_large_image', title, description },
    robots: { index: true, follow: true },
  };
}

export default async function LandingPage() {
  const { messages: { landing } } = await getPageMessages();
  const description = landing.hero_desc;
  const structuredData = {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: 'Bilim Nuru',
    url: siteUrl,
    description,
    applicationCategory: 'EducationalApplication',
    publisher: {
      '@type': 'Organization',
      name: 'Bilim Nuru',
      url: siteUrl,
      logo: new URL('/logo.svg', siteUrl).href,
    },
  };
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, '\\u003c') }}
      />
      <LandingPageContent messages={landing} />
    </>
  );
}
