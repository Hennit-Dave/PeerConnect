/**
 * /login hosts the sign-in form and the password-reset views (R-04, R-07). The view lives
 * in the URL (`?view=`) so it survives the email-link redirect and the Back button.
 */
export type LoginView = 'sign-in' | 'forgot' | 'set-password';

export function parseLoginView(value: string | undefined): LoginView {
  if (value === 'forgot' || value === 'set-password') return value;
  return 'sign-in';
}

/** Link target for a /login view. `nextPath` rides along so a redirect target is kept. */
export function loginHref(view: LoginView, nextPath: string): string {
  const params = new URLSearchParams();
  if (view !== 'sign-in') params.set('view', view);
  if (nextPath !== '/') params.set('next', nextPath);
  const query = params.toString();
  return query ? `/login?${query}` : '/login';
}

/** What /auth/callback reported about the link that was opened, if anything. */
export type LinkResult = 'link-error' | 'sign-in' | null;

export function parseLinkResult(error: string | undefined, notice: string | undefined): LinkResult {
  if (error === 'auth') return 'link-error';
  if (notice === 'sign-in') return 'sign-in';
  return null;
}

/** The lock badge replaces the claimed check on every reset view. */
export function illustrationFor(view: LoginView): 'call' | 'reset' {
  return view === 'sign-in' ? 'call' : 'reset';
}
