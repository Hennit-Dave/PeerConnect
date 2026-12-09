import { NextResponse, type NextRequest } from 'next/server';

import { getSafeRedirectPath } from '@/lib/auth/safe-redirect';
import { updateSession } from '@/lib/supabase/proxy';

/** R-04: these routes skip the eligibility gate. `/` is handled separately (R-07). */
const GATE_EXEMPT_PREFIXES = ['/signup', '/login', '/guidelines', '/auth/callback'];

/** Internal rewrite target that renders only the eligibility modal (R-08). Never linked. */
const ELIGIBILITY_PATH = '/onboarding/eligibility';

/**
 * Set on the proxy's own rewrite. The development server does not run the proxy again on a
 * rewrite target, but `next start` does, and without this the "direct visit goes home" rule
 * below would redirect the rewrite itself and loop. A forged header only reaches the
 * modal-only page, which holds none of a gated screen's content.
 */
const REWRITE_MARKER_HEADER = 'x-pc-eligibility-rewrite';

function isGateExempt(pathname: string): boolean {
  return GATE_EXEMPT_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}

/**
 * A response built from scratch has none of the cookies `updateSession` set while refreshing
 * the session. Copy them across, or a redirect or rewrite can silently sign the user out.
 */
function withSessionCookies(response: NextResponse, session: NextResponse): NextResponse {
  session.cookies.getAll().forEach((cookie) => response.cookies.set(cookie));
  return response;
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // R-08: there is no eligibility page. A direct visit goes home, for every user state. The
  // proxy's own rewrite (marked) is let through, wherever the runtime re-runs the proxy on it.
  if (pathname === ELIGIBILITY_PATH) {
    if (request.headers.get(REWRITE_MARKER_HEADER) === '1') return NextResponse.next();
    const url = request.nextUrl.clone();
    url.pathname = '/';
    url.search = '';
    return NextResponse.redirect(url);
  }

  const { supabase, user, supabaseResponse } = await updateSession(request);

  // PKCE email/OAuth codes must hit the route handler (B-01), never a gate page.
  if (pathname !== '/auth/callback' && request.nextUrl.searchParams.has('code')) {
    const url = request.nextUrl.clone();
    url.pathname = '/auth/callback';
    return withSessionCookies(NextResponse.redirect(url), supabaseResponse);
  }

  if (!user) {
    // Signed-out `/` serves the landing page (R-07 / R-04). Other gated paths go to login.
    if (pathname !== '/' && !isGateExempt(pathname)) {
      const url = request.nextUrl.clone();
      url.pathname = '/login';
      url.searchParams.set('next', getSafeRedirectPath(pathname));
      return withSessionCookies(NextResponse.redirect(url), supabaseResponse);
    }
    return supabaseResponse;
  }

  const { data: eligibility, error } = await supabase.rpc('get_own_eligibility');
  if (error) {
    if (isGateExempt(pathname)) return supabaseResponse;
    const url = request.nextUrl.clone();
    url.pathname = '/login';
    return withSessionCookies(NextResponse.redirect(url), supabaseResponse);
  }

  const row = Array.isArray(eligibility) ? eligibility[0] : eligibility;
  const isEligible = Boolean(row?.age_eligibility_confirmed && row?.policy_accepted_at);

  // N-01, R-08: the server is the boundary. A gated route is rewritten to the modal page, so
  // none of the real screen's content (HTML or RSC payload) is sent. The URL stays as asked.
  if (!isEligible && !isGateExempt(pathname)) {
    const url = request.nextUrl.clone();
    url.pathname = ELIGIBILITY_PATH;
    // `request.headers` already carries the cookies updateSession refreshed.
    const headers = new Headers(request.headers);
    headers.set(REWRITE_MARKER_HEADER, '1');
    return withSessionCookies(
      NextResponse.rewrite(url, { request: { headers } }),
      supabaseResponse,
    );
  }

  // Answered QUESTIONS (2026-12-04): signed-in `/` → `/requests` (R-07).
  if (pathname === '/') {
    const url = request.nextUrl.clone();
    url.pathname = '/requests';
    return withSessionCookies(NextResponse.redirect(url), supabaseResponse);
  }

  return supabaseResponse;
}

// Only root-level image files skip the proxy (`[^/]*`). A nested path such as `/requests/x.png`
// is a gated screen with an odd id, and N-01 applies to it.
export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|icons/|manifest.webmanifest|[^/]*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
};
