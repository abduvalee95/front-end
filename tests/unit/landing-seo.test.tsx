import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, expect, it, vi } from 'vitest';

const locale = vi.hoisted(() => ({ value: 'ru' }));
vi.mock('next/headers', () => ({
  cookies: async () => ({ get: () => ({ value: locale.value }) }),
}));

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

it('uses the production origin consistently and only lists the homepage', async () => {
  vi.stubEnv('NEXT_PUBLIC_APP_URL', 'https://school.example/path?query=1');
  vi.stubEnv('VERCEL_PROJECT_PRODUCTION_URL', 'fallback.example');
  const { default: sitemap } = await import('@/app/sitemap');
  const { default: robots } = await import('@/app/robots');
  expect(sitemap().map(entry => entry.url)).toEqual(['https://school.example/']);
  expect(robots().sitemap).toBe('https://school.example/sitemap.xml');
});

it('accepts a bare production host when the configured URL is invalid', async () => {
  vi.stubEnv('NEXT_PUBLIC_APP_URL', 'invalid url');
  vi.stubEnv('VERCEL_PROJECT_PRODUCTION_URL', 'school.example');
  expect((await import('@/lib/seo')).siteUrl).toBe('https://school.example/');
});

it.each(['uz', 'ru', 'en', 'kg'])('matches %s landing content, metadata and structured data', async lang => {
  locale.value = lang;
  vi.stubEnv('NEXT_PUBLIC_APP_URL', 'https://school.example');
  const { default: Page, generateMetadata } = await import('@/app/page');
  const meta = await generateMetadata();
  const messages = await import(`../../messages/${lang}.json`);
  expect(meta.description).toBe(messages.default.landing.hero_desc);
  expect(meta.alternates?.canonical).toBe('https://school.example/');
  expect(meta.openGraph?.url).toBe(meta.alternates?.canonical);
  const html = renderToStaticMarkup(await Page());
  const copy = messages.default.landing;
  const heading = html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/)?.[1];
  for (const part of [copy.hero_title_1, copy.hero_title_2, copy.hero_title_3]) {
    expect(heading).toContain(renderToStaticMarkup(part));
  }
  const faq = html.match(/<section id="faq"[\s\S]*?<\/section>/)?.[0];
  for (const text of [copy.faq_q1, copy.faq_a1, copy.faq_q5, copy.faq_a5]) {
    expect(faq).toContain(renderToStaticMarkup(text));
  }
  for (const text of [copy.hero_desc, copy.hero_cta, copy.cta_primary]) {
    expect(html).toContain(renderToStaticMarkup(text));
  }
  expect(html).not.toMatch(/\blanding\.\w+/);
  const json = html.match(/<script type="application\/ld\+json">(.+?)<\/script>/)?.[1];
  expect(JSON.parse(json!)).toMatchObject({
    '@type': 'SoftwareApplication',
    publisher: { '@type': 'Organization' },
    url: meta.alternates?.canonical,
    description: meta.description,
  });
});
