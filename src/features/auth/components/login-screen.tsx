import { loginHref, type LinkResult, type LoginView } from '../login-view';

import { ForgotPasswordForm } from './forgot-password-form';
import { LoginForm } from './login-form';
import { SetPasswordForm } from './set-password-form';

type LoginScreenProps = {
  view: LoginView;
  nextPath: string;
  linkResult: LinkResult;
};

/** Picks the /login view: sign-in, request a reset link, or set a new password. */
export function LoginScreen({ view, nextPath, linkResult }: LoginScreenProps) {
  if (view === 'forgot') return <ForgotPasswordForm nextPath={nextPath} />;
  if (view === 'set-password') return <SetPasswordForm nextPath={nextPath} />;
  return (
    <LoginForm
      nextPath={nextPath}
      forgotHref={loginHref('forgot', nextPath)}
      linkResult={linkResult}
    />
  );
}
