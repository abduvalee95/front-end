import { siteUrl } from '@/lib/seo';
import type { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  return {
    sitemap: new URL('/sitemap.xml', siteUrl).href,
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/dashboard', '/finance', '/students', '/teachers', '/groups', '/leads', '/reports', '/analytics', '/subjects', '/journal', '/attendance', '/schedule', '/settings', '/admin'],
      },
    ],
  };
}
