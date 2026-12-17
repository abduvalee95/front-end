import 'server-only';

const DEVELOP_BACKEND = 'https://back-end-git-develop-abduvalee95s-projects.vercel.app';

// Only send via server-side fetch to this exact origin with redirect: 'error'.
// Never pass these headers through a rewrite or a browser response.
export function backendPreviewHeaders(
  backendUrl: string,
  env: Readonly<Record<string, string | undefined>> = process.env,
): Record<string, string> {
  if (env.VERCEL_ENV !== 'preview' || env.VERCEL_GIT_COMMIT_REF !== 'develop'
    || backendUrl !== DEVELOP_BACKEND) return {};

  const secret = env.BACKEND_PREVIEW_ACCESS_SECRET?.trim();
  return secret ? { 'x-vercel-protection-bypass': secret } : {};
}

export function isDevelopPreview(): boolean {
  return process.env.VERCEL_ENV === 'preview' && process.env.VERCEL_GIT_COMMIT_REF === 'develop';
}

export function testRegistrationEnabled(): boolean {
  return isDevelopPreview() || (process.env.NODE_ENV === 'development' && !process.env.VERCEL
    && process.env.LOCAL_TEST_REGISTRATION === 'true' && process.env.API_URL === 'http://localhost:3001');
}
