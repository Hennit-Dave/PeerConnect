'use client';

import { useState } from 'react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { TextLink } from '@/components/ui/text-link';
import { trimField, trimOnBlur } from '@/lib/text/trim-field';

import { authAppOrigin } from '../app-origin';
import { useAutofillSync } from '../hooks/use-autofill-sync';
import { useRequestPasswordReset } from '../hooks/use-request-password-reset';
import { loginHref } from '../login-view';
import { validateEmailField } from '../schemas';

type ForgotPasswordFormProps = {
  nextPath: string;
};

export function ForgotPasswordForm({ nextPath }: ForgotPasswordFormProps) {
  const reset = useRequestPasswordReset();

  const [email, setEmail] = useState('');
  const [emailError, setEmailError] = useState<string | undefined>();
  const [sentTo, setSentTo] = useState<string | null>(null);
  const formRef = useAutofillSync({ email: { value: email, set: setEmail } });

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    // Read the live DOM value so password-manager autofill works on the first click.
    const formData = new FormData(event.currentTarget);
    const nextEmail = trimField(String(formData.get('email') ?? email));
    setEmail(nextEmail);

    const error = validateEmailField(nextEmail);
    setEmailError(error);
    if (error) return;

    // The reset link comes back through /auth/callback and lands on the set-password view.
    const next = encodeURIComponent(loginHref('set-password', nextPath));
    reset.mutate(
      { email: nextEmail, redirectTo: `${authAppOrigin()}/auth/callback?next=${next}` },
      { onSuccess: () => setSentTo(nextEmail) },
    );
  }

  const backToLogin = (
    <TextLink href={loginHref('sign-in', nextPath)} className="self-center">
      Back to log in
    </TextLink>
  );

  if (sentTo) {
    return (
      <section className="flex flex-col gap-4 text-center">
        <h1 className="text-2xl font-semibold text-on-surface">Check your email</h1>
        <p className="text-sm text-on-surface">
          If an account exists for {sentTo}, we sent a link to reset its password. The link works
          once.
        </p>
        <p className="text-sm text-on-surface-variant">
          Signed up with Google? Use Continue with Google on the sign-in page instead.
        </p>
        <Button type="button" variant="ghost" onClick={() => setSentTo(null)}>
          Use a different email
        </Button>
        {backToLogin}
      </section>
    );
  }

  return (
    <section className="flex flex-col gap-6">
      <div className="flex flex-col gap-1 text-center">
        <h1 className="text-2xl font-semibold text-on-surface">Reset your password</h1>
        <p className="text-sm text-on-surface-variant">
          Enter the email you sign in with and we will send you a link.
        </p>
      </div>

      <form
        ref={formRef}
        method="post"
        className="flex flex-col gap-4"
        onSubmit={onSubmit}
        noValidate
      >
        <Input
          label="Email"
          name="email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          onBlur={trimOnBlur(setEmail)}
          error={emailError}
          required
        />
        {reset.error ? (
          <p className="text-sm text-error-on-container" role="alert">
            {reset.error.message}
          </p>
        ) : null}
        <Button type="submit" isPending={reset.isPending}>
          Send reset link
        </Button>
      </form>

      {backToLogin}
    </section>
  );
}
