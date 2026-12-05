import { loginHref, type LoginView } from '../login-view';

import { ForgotPasswordForm } from './forgot-password-form';
import { LoginForm } from './login-form';
import { SetPasswordForm } from './set-password-form';

type LoginScreenProps = {
  view: LoginView;
  nextPath: string;
  hasLinkError: boolean;
};

/** Picks the /login view: sign-in, request a reset link, or set a new password. */
export function LoginScreen({ view, nextPath, hasLinkError }: LoginScreenProps) {
  if (view === 'forgot') return <ForgotPasswordForm nextPath={nextPath} />;
  if (view === 'set-password') return <SetPasswordForm nextPath={nextPath} />;
  return (
    <LoginForm
      nextPath={nextPath}
      forgotHref={loginHref('forgot', nextPath)}
      hasLinkError={hasLinkError}
    />
  );
}
