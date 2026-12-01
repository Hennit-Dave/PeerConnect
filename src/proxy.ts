import { NextResponse, type NextRequest } from 'next/server';

import { getSafeRedirectPath } from '@/lib/auth/safe-redirect';
import { updateSession } from '@/lib/supabase/proxy';

const GATE_EXEMPT_PREFIXES = [
  '/signup',
  '/login',
  '/onboarding',
  '/guidelines',
  '/auth/callback',
];

function isGateExempt(pathname: string): boolean {
  return GATE_EXEMPT_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}

export async function proxy(request: NextRequest) {
  const { supabase, user, supabaseResponse } = await updateSession(request);
  const { pathname } = request.nextUrl;

  // PKCE email/OAuth codes must hit the route handler (B-01), never /login via the `/` gate.
  if (pathname !== '/auth/callback' && request.nextUrl.searchParams.has('code')) {
    const url = request.nextUrl.clone();
    url.pathname = '/auth/callback';
    return NextResponse.redirect(url);
  }

  if (!user) {
    if (pathname === '/' || (!isGateExempt(pathname) && pathname !== '/')) {
      if (pathname === '/') {
        const url = request.nextUrl.clone();
        url.pathname = '/login';
        return NextResponse.redirect(url);
      }
      if (!isGateExempt(pathname)) {
        const url = request.nextUrl.clone();
        url.pathname = '/login';
        url.searchParams.set('next', getSafeRedirectPath(pathname));
        return NextResponse.redirect(url);
      }
    }
    return supabaseResponse;
  }

  if (isGateExempt(pathname) && pathname !== '/guidelines') {
    // Signed-in users may still visit guidelines; other exempt auth pages are fine too.
  }

  const { data: eligibility, error } = await supabase.rpc('get_own_eligibility');
  if (error) {
    const url = request.nextUrl.clone();
    url.pathname = '/login';
    return NextResponse.redirect(url);
  }

  const row = Array.isArray(eligibility) ? eligibility[0] : eligibility;
  const isEligible = Boolean(row?.age_eligibility_confirmed && row?.policy_accepted_at);

  if (!isEligible && !isGateExempt(pathname)) {
    const url = request.nextUrl.clone();
    url.pathname = '/onboarding/eligibility';
    return NextResponse.redirect(url);
  }

  if (pathname === '/') {
    const url = request.nextUrl.clone();
    url.pathname = `/profile/${user.id}`;
    return NextResponse.redirect(url);
  }

  return supabaseResponse;
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|icons/|manifest.webmanifest|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
};
