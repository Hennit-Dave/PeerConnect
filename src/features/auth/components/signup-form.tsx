'use client';

import Link from 'next/link';
import { useState } from 'react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

import { authAppOrigin } from '../app-origin';
import { useGoogleSignIn } from '../hooks/use-google-sign-in';
import { useSignUp } from '../hooks/use-sign-up';
import { validateAuthForm } from '../schemas';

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
    const nextEmail = String(formData.get('email') ?? email);
    const nextPassword = String(formData.get('password') ?? password);
    setEmail(nextEmail);
    setPassword(nextPassword);

    const errors = validateAuthForm({ email: nextEmail, password: nextPassword });
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    try {
      const emailRedirectTo = `${authAppOrigin()}/auth/callback`;
      await signUp.mutateAsync({
        email: nextEmail.trim(),
        password: nextPassword,
        emailRedirectTo,
      });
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
      <div className="mx-auto flex w-full max-w-md flex-col gap-4 p-4">
        <h1 className="text-2xl font-semibold text-on-surface">Check your email</h1>
        <p className="text-on-surface">
          We sent a confirmation link to {email.trim()}. Open it to finish creating your account,
          then sign in.
        </p>
        <Link className="font-semibold text-primary underline" href="/login">
          Back to sign in
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-6 p-4">
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-semibold text-on-surface">Create account</h1>
        <p className="text-sm text-on-surface-variant">
          Peer tutoring for college and university students.
        </p>
      </div>

      <form className="flex flex-col gap-4" onSubmit={onSubmit} noValidate>
        <Input
          label="Email"
          name="email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          error={fieldErrors.email}
          required
        />
        <Input
          label="Password"
          name="password"
          type="password"
          autoComplete="new-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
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

      <Button type="button" variant="secondary" isPending={isPending} onClick={() => void onGoogle()}>
        Continue with Google
      </Button>

      <p className="text-sm text-on-surface-variant">
        Already have an account?{' '}
        <Link className="font-semibold text-primary underline" href="/login">
          Sign in
        </Link>
      </p>
      <p className="text-sm text-on-surface-variant">
        By continuing you will confirm eligibility and acknowledge our{' '}
        <Link className="text-primary underline" href="/guidelines">
          Guidelines &amp; Policy
        </Link>
        .
      </p>
    </div>
  );
}
