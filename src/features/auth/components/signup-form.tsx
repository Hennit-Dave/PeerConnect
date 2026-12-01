'use client';

import { useState } from 'react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { TextLink } from '@/components/ui/text-link';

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
      <section className="flex flex-col gap-4 rounded-card bg-surface-container-lowest p-4 shadow-card">
        <h1 className="text-xl font-semibold text-on-surface">Check your email</h1>
        <p className="text-on-surface">
          We sent a confirmation link to {email.trim()}. Open it to finish creating your account,
          then sign in.
        </p>
        <TextLink href="/login">Back to sign in</TextLink>
      </section>
    );
  }

  return (
    <section className="flex flex-col gap-6 rounded-card bg-surface-container-lowest p-4 shadow-card">
      <div className="flex flex-col gap-1">
        <p className="text-sm font-semibold text-on-surface">PeerConnect</p>
        <h1 className="text-2xl font-semibold text-on-surface">Create account</h1>
        <p className="text-sm text-on-surface-variant">
          Use email or Google. You will confirm eligibility next.
        </p>
      </div>

      <Button type="button" variant="outline" isPending={isPending} onClick={() => void onGoogle()}>
        Continue with Google
      </Button>

      <div className="flex items-center gap-3" role="separator" aria-orientation="horizontal">
        <div className="h-px flex-1 bg-outline-variant" />
        <span className="text-sm text-on-surface-variant">or</span>
        <div className="h-px flex-1 bg-outline-variant" />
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

      <div className="flex flex-col gap-1">
        <p className="flex flex-wrap items-center gap-x-1 text-sm text-on-surface-variant">
          <span>Already have an account?</span>
          <TextLink href="/login">Sign in</TextLink>
        </p>
        <TextLink href="/" weight="normal">
          What is PeerConnect?
        </TextLink>
        <p className="flex flex-wrap items-center gap-x-1 text-sm text-on-surface-variant">
          <span>By continuing you will confirm eligibility and acknowledge our</span>
          <TextLink href="/guidelines" weight="normal">
            Guidelines &amp; Policy
          </TextLink>
        </p>
      </div>
    </section>
  );
}
