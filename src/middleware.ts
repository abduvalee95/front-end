import { NextRequest, NextResponse } from 'next/server';
import { logger } from '@/lib/logger';
import { verifyAccessToken } from '@/lib/auth/verify-token';
import { BACKEND_URL } from '@/lib/server-env';
import { backendPreviewHeaders, isDevelopPreview } from '@/lib/auth/backend-preview';
import { canAccess } from '@/lib/rbac';

export default async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Keep cookies and CSRF on the configured branch domain, even when a
  // developer enters through a per-commit deployment link.
  if (isDevelopPreview() && ['GET', 'HEAD'].includes(request.method)
    && ['/login', '/register'].includes(pathname) && process.env.AUTH_APP_URL) {
    const canonical = new URL(process.env.AUTH_APP_URL);
    if (canonical.protocol === 'https:' && canonical.origin !== request.nextUrl.origin) {
      return NextResponse.redirect(new URL(pathname + request.nextUrl.search, canonical.origin));
    }
  }

  // 1. API Proxy for external backend
  if (pathname.startsWith('/api/proxy/')) {
    // Authentication must go through the BFF, which removes credentials from
    // browser responses. Never expose a second, raw-token auth path.
    let proxyPath = pathname.slice('/api/proxy'.length);
    try {
      // Reject ambiguities rather than allowing another HTTP layer to decode
      // an auth path after this boundary has already checked it.
      proxyPath = decodeURIComponent(proxyPath);
    } catch {
      return NextResponse.json({ message: 'Invalid proxy path' }, { status: 400 });
    }
    if (proxyPath.includes('%') || proxyPath.includes('\\') || proxyPath.includes('//')
      || proxyPath.split('/').some(segment => segment === '.' || segment === '..')) {
      return NextResponse.json({ message: 'Invalid proxy path' }, { status: 400 });
    }
    if (/^\/auth(?:\/|$)/i.test(proxyPath)) {
      return NextResponse.json({ message: 'Use the authentication BFF' }, { status: 404 });
    }
    // CSRF defense-in-depth: state-changing requests must come from our own
    // origin. Browsers always send Origin on cross-site POST/PUT/PATCH/DELETE;
    // same-origin server-side fetches (e.g. AI tools) send none and pass.
    // Behind the nginx TLS proxy the container sees http://, so the expected
    // origin must be rebuilt from X-Forwarded-Proto/Host (nginx overwrites
    // both; a browser can't set X-Forwarded-* cross-site without a preflight).
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      const origin = request.headers.get('origin');
      if (origin) {
        const proto =
          request.headers.get('x-forwarded-proto') ?? request.nextUrl.protocol.replace(':', '');
        const host =
          request.headers.get('x-forwarded-host') ??
          request.headers.get('host') ??
          request.nextUrl.host;
        if (origin !== `${proto}://${host}`) {
          return NextResponse.json({ message: 'Cross-origin request rejected' }, { status: 403 });
        }
      }
    }

    const accessToken = request.cookies.get('access_token')?.value;
    if (isDevelopPreview()) {
      const preview = backendPreviewHeaders(BACKEND_URL);
      if (!preview['x-vercel-protection-bypass']) {
        return NextResponse.json({ message: 'Preview backend unavailable' }, { status: 503 });
      }
      if (!accessToken || (await verifyAccessToken(accessToken)).status !== 'valid') {
        return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
      }
      // Never forward browser cookies, proxy controls or caller-supplied credentials.
      const headers = new Headers({ ...preview, Authorization: `Bearer ${accessToken}` });
      for (const key of ['accept', 'content-type', 'idempotency-key', 'range']) {
        const value = request.headers.get(key);
        if (value) headers.set(key, value);
      }
      const url = new URL(BACKEND_URL);
      url.pathname = '/api' + pathname.slice('/api/proxy'.length);
      url.search = request.nextUrl.search;
      try {
        const upstream = await fetch(url, {
          method: request.method, headers, redirect: 'error', cache: 'no-store',
          body: request.body, signal: AbortSignal.timeout(30_000),
        });
        const output = new Headers({ 'cache-control': 'private, no-store' });
        for (const key of ['content-type', 'content-disposition', 'retry-after', 'content-range']) {
          const value = upstream.headers.get(key);
          if (value) output.set(key, value);
        }
        if (upstream.status === 401 && !output.get('content-type')?.includes('application/json')) {
          return NextResponse.json({ message: 'Preview backend unavailable' }, { status: 502 });
        }
        return new NextResponse(upstream.body, { status: upstream.status, headers: output });
      } catch {
        return NextResponse.json({ message: 'Preview backend unavailable' }, { status: 502 });
      }
    }

    const requestHeaders = new Headers(request.headers);
    requestHeaders.delete('Authorization');
    requestHeaders.delete('X-Auth-BFF-Secret');
    requestHeaders.delete('Cookie');

    if (accessToken) {
      requestHeaders.set('Authorization', `Bearer ${accessToken}`);
    }

    const targetPath = pathname.replace(/^\/api\/proxy/, '');

    // Backend has a global `/api` prefix (NestJS setGlobalPrefix('api'))
    const targetUrl = `${BACKEND_URL.replace(/\/$/, '')}/api${targetPath}${request.nextUrl.search}`;

    logger.debug(`[Proxy] ${request.method} ${pathname} -> ${targetUrl}`);

    return NextResponse.rewrite(new URL(targetUrl), {
      request: { headers: requestHeaders },
    });
  }

  // Exact, opt-in design sandbox. It never issues sessions or calls the backend.
  if (pathname === '/auth-preview') {
    if (process.env.AUTH_DESIGN_PREVIEW !== 'true') {
      return new NextResponse(null, { status: 404 });
    }
    return NextResponse.next();
  }

  // 2. Auth Route Protection (Enterprise SaaS Grade)
  const hasAccessToken = request.cookies.has('access_token');
  const hasRefreshToken = request.cookies.has('refresh_token');
  const isAuth = hasAccessToken || hasRefreshToken;
  const hasAccount = request.cookies.has('account_session');

  // An account session cannot authorize tenant data. These pages resolve the
  // opaque session against the backend before displaying memberships.
  if (pathname === '/onboarding' || pathname.startsWith('/onboarding/')) {
    if (hasAccount) return NextResponse.next();
    return NextResponse.redirect(new URL('/login?next=/onboarding', request.url));
  }
  
  // Define route types by explicit public lists instead of hardcoded protected ones
  const publicRoutes = [
    '/',
    '/robots.txt',
    '/sitemap.xml',
    '/opengraph-image',
    '/twitter-image',
    '/manifest.webmanifest',
    '/register',
    '/verify-email',
    '/forgot-password',
    '/reset-password',
    '/accept-invitation',
  ];
  const authRoutes = ['/login']; // Routes that logged-in users shouldn't access (like login page)

  /**
   * Assets served straight out of /public.
   *
   * Anchored to a SINGLE path segment on purpose. `/logo.svg` is an asset;
   * `/students/42.svg` is the student-detail route with a crafted id. Any rule
   * that looks for a dot *anywhere* in the path — which is what the previous
   * `pathname.includes('.')` check did — hands an attacker every dynamic route
   * in the app as a public one, since `[id]` happily matches `abc.def`.
   *
   * Failing the other way is safe: a newly added nested asset would require a
   * session rather than skipping auth.
   */
  const ROOT_STATIC_ASSET =
    /^\/[^/]+\.(?:svg|png|jpg|jpeg|gif|webp|avif|ico|bmp|css|js|map|txt|xml|json|webmanifest|woff2?|ttf|otf|eot)$/;

  const isPublicRoute = publicRoutes.includes(pathname) ||
    pathname.startsWith('/_next/') ||
    pathname.startsWith('/api/auth/') || // Auth endpoints are public
    // Workflow runtime endpoints carry their own signed tokens (see
    // src/app/.well-known/workflow/**) and are called without a session.
    pathname.startsWith('/.well-known/') ||
    // Workflow trigger/status endpoints authenticate with x-admin-secret, not
    // a cookie — they are called by cron, which has no session. Gating them on
    // a cookie here made them unreachable by the only caller they have: the
    // daily reminder pass could not be triggered at all. The handler enforces
    // the secret in constant time (src/lib/auth/admin-secret.ts).
    pathname.startsWith('/api/workflows/') ||
    ROOT_STATIC_ASSET.test(pathname);

  const isAuthRoute = authRoutes.includes(pathname);

  // Any route that is not explicitly public or auth is considered protected
  const isProtectedRoute = !isPublicRoute && !isAuthRoute;

  // Skip middleware for public routes
  if (isPublicRoute) {
    return NextResponse.next();
  }

  // Block unauthenticated access to protected routes. A page navigation is sent
  // to the login form; an API call gets a JSON 401, because fetch() follows a
  // 307 and would otherwise read the login page's own 200 as a successful
  // response to a request that was in fact refused.
  //
  // Every /api route this can reach re-checks auth for itself — the AI routes
  // verify the token signature, the workflow route checks its admin secret, and
  // /api/proxy/* returned earlier — so answering 401 here is a clearer form of
  // the same refusal, not a weaker one.
  if (isProtectedRoute && !isAuth) {
    if (pathname.startsWith('/api')) {
      return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
    }
    if (hasAccount) return NextResponse.redirect(new URL('/onboarding', request.url));
    const loginUrl = new URL('/login', request.url);
    loginUrl.searchParams.set('redirect', pathname);
    return NextResponse.redirect(loginUrl);
  }

  // Generic RBAC: enforce role restrictions using a SIGNATURE-VERIFIED token,
  // so a forged/edited cookie cannot reach a role-gated route. A 'valid' or
  // 'expired' token both carry an authentic role (an expired token was still
  // validly signed) — we honour it and let the request through so the client
  // can silently refresh. Only 'invalid' (forged/malformed) yields a null role.
  // canAccess() then returns false; the `!startsWith('/dashboard')` guard
  // prevents redirecting /dashboard -> /dashboard forever.
  if (isAuth && isProtectedRoute) {
    const accessToken = request.cookies.get('access_token')?.value;
    if (accessToken) {
      const result = await verifyAccessToken(accessToken);
      const role = result.status === 'invalid' ? null : result.claims.role;

      // The platform SUPER_ADMIN lives in /admin — org CRM pages query
      // org-scoped endpoints that the backend denies for this role (403
      // toast spam). Keep page navigations in the console; API calls pass.
      if (role === 'SUPER_ADMIN' && !pathname.startsWith('/admin') && !pathname.startsWith('/api')) {
        return NextResponse.redirect(new URL('/admin/dashboard', request.url));
      }

      // Page navigations redirect; API calls must not. A 307 to /dashboard in
      // answer to `fetch('/api/…')` is worse than useless: the redirect is
      // followed, the client sees a 2xx from a page it never asked for, and a
      // write that was actually refused can read as success. Route handlers
      // return their own JSON 401/403 instead. (The SUPER_ADMIN branch above
      // already carved out /api; this branch had not.)
      //
      // No role gate is lost here: every ROUTE_ROLES key is a page path, so
      // canAccess() is already true for /api/* whenever the role is non-null.
      // The only requests this releases are the ones carrying an unverifiable
      // token, which each handler rejects on its own.
      if (
        !canAccess(pathname, role) &&
        !pathname.startsWith('/dashboard') &&
        !pathname.startsWith('/api')
      ) {
        return NextResponse.redirect(new URL('/dashboard', request.url));
      }
    }
  }

  // Redirect authenticated users away from auth pages
  const accountTransition = ['/accept-invitation', '/onboarding'].includes(request.nextUrl.searchParams.get('next') ?? '');
  if (isAuthRoute && isAuth && !accountTransition && !request.nextUrl.searchParams.has('auth_error')) {
    return NextResponse.redirect(new URL('/dashboard', request.url));
  }

  return NextResponse.next();
}

export const config = {
  /**
   * Only framework-reserved prefixes are excluded here, because anything the
   * matcher skips never reaches the auth check above.
   *
   * The previous `.*\.(?:svg|png|…)$` exclusion was a second, independent
   * bypass of exactly the same shape as the `includes('.')` one: it is
   * unanchored, so `/students/42.png` matched it, middleware never ran, and
   * the route rendered to anonymous users. Extension-based exclusions cannot
   * be made safe while dynamic segments exist — /public assets are handled by
   * the single-segment ROOT_STATIC_ASSET rule inside the middleware instead.
   */
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
