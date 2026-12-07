import { NextResponse } from 'next/server';

import { callbackFailurePath } from '@/features/auth/callback-failure';
import { getSafeRedirectPath } from '@/lib/auth/safe-redirect';
import { createClient } from '@/lib/supabase/server';

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get('code');
  const next = getSafeRedirectPath(searchParams.get('next'), '/');
  let errorCode: string | undefined;

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      return NextResponse.redirect(`${origin}${next}`);
    }
    errorCode = error.code;
  }

  return NextResponse.redirect(`${origin}${callbackFailurePath(errorCode, next)}`);
}
