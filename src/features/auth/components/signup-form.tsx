'use client';

import { useState } from 'react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { PasswordInput } from '@/components/ui/password-input';
import { TextLink } from '@/components/ui/text-link';
import { trimField, trimOnBlur } from '@/lib/text/trim-field';

import { authAppOrigin } from '../app-origin';
import { useGoogleSignIn } from '../hooks/use-google-sign-in';
import { useSignUp } from '../hooks/use-sign-up';
import { validateSignUpForm } from '../schemas';

import { GoogleButton } from './google-button';

export function SignupForm() {
  const signUp = useSignUp();
  const google = useGoogleSignIn();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<{ email?: string; password?: string }>({});
  const [checkEmail, setCheckEmail] = useState(false);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    // Read the live DOM values so password-manager autofill works on the first click.
    const formData = new FormData(event.currentTarget);
    const nextEmail = trimField(String(formData.get('email') ?? email));
    const nextPassword = trimField(String(formData.get('password') ?? password));
    setEmail(nextEmail);
    setPassword(nextPassword);

    const errors = validateSignUpForm({ email: nextEmail, password: nextPassword });
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    try {
      const emailRedirectTo = `${authAppOrigin()}/auth/callback`;
      await signUp.mutateAsync({
        email: nextEmail,
        password: nextPassword,
        emailRedirectTo,
      });
      setPassword('');
      setCheckEmail(true);
    } catch {
      // error shown via mutation state
    }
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
          We sent a confirmation link to {email}. Open it to finish creating your account, then sign
          in.
        </p>
        <TextLink href="/login">Back to sign in</TextLink>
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

      <form method="post" className="flex flex-col gap-4" onSubmit={onSubmit} noValidate>
        <Input
          label="Email"
          name="email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          onBlur={trimOnBlur(setEmail)}
          error={fieldErrors.email}
          required
        />
        <PasswordInput
          label="Password"
          name="password"
          autoComplete="new-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          onBlur={trimOnBlur(setPassword)}
          error={fieldErrors.password}
          required
        />
        {formError ? (
          <p className="text-sm text-error" role="alert">
            {formError}
          </p>
        ) : null}
        <Button type="submit" isPending={isPending}>
          Sign up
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
