import { loginHref } from './login-view';

/** The browser has no code verifier for this link, or one that a later flow replaced. */
const VERIFIER_ERROR_CODES = ['pkce_code_verifier_not_found', 'bad_code_verifier'];

/**
 * Where /auth/callback sends a link it could not turn into a session. Supabase adds the code
 * only after it has accepted the email link, so a verifier problem leaves a confirmed address
 * that just needs a normal sign-in. A reset link still needs a new link, so it keeps the error.
 */
export function callbackFailurePath(errorCode: string | undefined, nextPath: string): string {
  const isResetLink = nextPath.startsWith(loginHref('set-password', '/'));
  const isVerifierProblem = errorCode !== undefined && VERIFIER_ERROR_CODES.includes(errorCode);

  if (isVerifierProblem && !isResetLink) return '/login?notice=sign-in';
  return '/login?error=auth';
}
