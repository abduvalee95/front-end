// Preview deployments must point to the production site, never their own host.
function siteOrigin(): string {
  for (const value of [process.env.NEXT_PUBLIC_APP_URL, process.env.VERCEL_PROJECT_PRODUCTION_URL]) {
    const raw = value?.trim();
    if (!raw) continue;
    try {
      const url = new URL(raw.includes('://') ? raw : 'https://' + raw);
      if (['https:', 'http:'].includes(url.protocol) && !url.username && !url.password) {
        return url.origin;
      }
    } catch {
      // Try the next configured origin.
    }
  }
  return 'https://bilimnuru.uz';
}

export const siteUrl = siteOrigin() + '/';
