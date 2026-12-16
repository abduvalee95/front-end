import 'server-only';

const DEVELOP_BACKEND = 'https://back-end-git-develop-abduvalee95s-projects.vercel.app';

// Use only on fixed backend auth routes with redirect: 'error'. Never include
// these headers in a browser response or a general-purpose proxy rewrite.
export function backendPreviewHeaders(
  backendUrl: string,
  env: Readonly<Record<string, string | undefined>> = process.env,
): Record<string, string> {
  if (env.VERCEL_ENV !== 'preview' || env.VERCEL_GIT_COMMIT_REF !== 'develop'
    || backendUrl !== DEVELOP_BACKEND) return {};

  const secret = env.BACKEND_PREVIEW_ACCESS_SECRET?.trim();
  return secret ? { 'x-vercel-protection-bypass': secret } : {};
}

export function testRegistrationEnabled(): boolean {
  return process.env.VERCEL_ENV === 'preview' && process.env.VERCEL_GIT_COMMIT_REF === 'develop';
}
