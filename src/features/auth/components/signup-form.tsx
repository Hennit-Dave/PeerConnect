'use client';

import { useState } from 'react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { PasswordInput } from '@/components/ui/password-input';
import { TextLink } from '@/components/ui/text-link';
import { trimField, trimOnBlur } from '@/lib/text/trim-field';

import { authAppOrigin } from '../app-origin';
import { useAutofillSync } from '../hooks/use-autofill-sync';
import { useGoogleSignIn } from '../hooks/use-google-sign-in';
import { useSignUp } from '../hooks/use-sign-up';
import { useSignupFormState } from '../hooks/use-signup-form-state';
import { meetsPasswordRules } from '../password-rules';
import { validateEmailField } from '../schemas';

import { GoogleButton } from './google-button';
import { PasswordRequirements } from './password-requirements';

export function SignupForm() {
  const signUp = useSignUp();
  const google = useGoogleSignIn();
  const form = useSignupFormState();
  const formRef = useAutofillSync({
    email: { value: form.email, set: form.changeEmail },
    password: { value: form.password, set: form.setPassword },
  });
  const [checkEmail, setCheckEmail] = useState(false);

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    // Read the live DOM values so autofill that raised no event is still seen.
    const formData = new FormData(event.currentTarget);
    const email = trimField(String(formData.get('email') ?? form.email));
    const password = trimField(String(formData.get('password') ?? form.password));
    form.commitEmail(email);
    form.setPassword(password);

    // Enter inside a field must do nothing while Create account is disabled.
    if (validateEmailField(email) || !meetsPasswordRules(password)) return;

    signUp.mutate(
      { email, password, emailRedirectTo: `${authAppOrigin()}/auth/callback` },
      {
        onSuccess: () => {
          form.setPassword('');
          setCheckEmail(true);
        },
      },
    );
  }

  async function onGoogle() {
    const redirectTo = `${authAppOrigin()}/auth/callback`;
    const data = await google.mutateAsync({ redirectTo });
    if (data.url) {
      window.location.assign(data.url);
    }
  }

  const isPending = signUp.isPending || google.isPending;
  const formError = signUp.error?.message ?? google.error?.message;

  if (checkEmail) {
    return (
      <section className="flex flex-col gap-4 text-center">
        <h1 className="text-2xl font-semibold text-on-surface">Check your email</h1>
        <p className="text-on-surface">
          We sent a confirmation link to {form.email}. Open it to finish creating your account, then
          sign in.
        </p>
        <TextLink href="/login" className="self-center">
          Back to sign in
        </TextLink>
      </section>
    );
  }

  return (
    <section className="flex flex-col gap-6">
      <div className="flex flex-col gap-1 text-center">
        <h1 className="text-2xl font-semibold text-on-surface">Create account</h1>
        <p className="text-sm text-on-surface-variant">
          Use email or Google. You will confirm eligibility next.
        </p>
      </div>

      <GoogleButton isPending={isPending} onClick={() => void onGoogle()} />

      <div className="flex items-center gap-3" role="separator" aria-orientation="horizontal">
        <div className="h-px flex-1 bg-outline-variant" />
        <span className="text-sm text-on-surface-variant">or</span>
        <div className="h-px flex-1 bg-outline-variant" />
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
          value={form.email}
          onChange={(e) => form.changeEmail(e.target.value)}
          onBlur={(e) => form.commitEmail(e.target.value)}
          error={form.emailMessage}
          required
        />
        <div>
          <PasswordInput
            label="Password"
            name="password"
            autoComplete="new-password"
            value={form.password}
            onChange={(e) => form.setPassword(e.target.value)}
            onBlur={trimOnBlur(form.setPassword)}
            aria-describedby="password-requirements"
            required
          />
          <PasswordRequirements id="password-requirements" password={form.password} />
        </div>
        {formError ? (
          <p className="text-sm text-error-on-container" role="alert">
            {formError}
          </p>
        ) : null}
        <Button type="submit" isPending={isPending} disabled={!form.canSubmit}>
          Create account
        </Button>
      </form>

      <div className="flex flex-col items-center gap-1 text-center">
        <p className="flex flex-wrap items-center justify-center gap-x-1 text-sm text-on-surface-variant">
          <span>Already have an account?</span>
          <TextLink href="/login">Sign in</TextLink>
        </p>
        <p className="flex flex-wrap items-center justify-center gap-x-1 text-xs text-on-surface-variant">
          <span>By continuing you will confirm eligibility and acknowledge our</span>
          <TextLink href="/guidelines" weight="normal" className="text-xs">
            Guidelines &amp; Policy
          </TextLink>
        </p>
      </div>
    </section>
  );
}
