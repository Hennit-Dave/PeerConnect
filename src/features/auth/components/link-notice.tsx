import type { LinkResult } from '../login-view';

type LinkNoticeProps = {
  result: LinkResult;
};

/** The line above the sign-in fields after an emailed or provider link came back. */
export function LinkNotice({ result }: LinkNoticeProps) {
  if (result === 'link-error') {
    return (
      <p
        className="rounded-button bg-error-container px-3 py-2 text-sm text-error-on-container"
        role="alert"
      >
        That link has expired or was already used. Sign in below, or use Forgot password to get a
        new link.
      </p>
    );
  }

  if (result === 'sign-in') {
    return (
      <p
        className="rounded-button bg-surface-container-low px-3 py-2 text-sm text-on-surface"
        role="status"
      >
        If you were confirming your email, it is confirmed. Sign in below to continue.
      </p>
    );
  }

  return null;
}
