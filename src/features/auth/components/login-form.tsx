'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

import { authAppOrigin } from '../app-origin';
import { useGoogleSignIn } from '../hooks/use-google-sign-in';
import { useSignIn } from '../hooks/use-sign-in';
import { validateAuthForm } from '../schemas';

type LoginFormProps = {
  nextPath: string;
};

export function LoginForm({ nextPath }: LoginFormProps) {
  const router = useRouter();

  const signIn = useSignIn();
  const google = useGoogleSignIn();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<{ email?: string; password?: string }>({});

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
      await signIn.mutateAsync({ email: nextEmail.trim(), password: nextPassword });
      router.replace(nextPath);
      router.refresh();
    } catch {
      // error shown via mutation state
    }
  }

  async function onGoogle() {
    const redirectTo = `${authAppOrigin()}/auth/callback?next=${encodeURIComponent(nextPath)}`;
    const data = await google.mutateAsync({ redirectTo });
    if (data.url) {
      window.location.assign(data.url);
    }
  }

  const isPending = signIn.isPending || google.isPending;
  const formError = signIn.error?.message ?? google.error?.message;

  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-6 p-4">
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-semibold text-on-surface">Sign in</h1>
        <p className="text-sm text-on-surface-variant">Welcome back to PeerConnect.</p>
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
          autoComplete="current-password"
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
          Sign in
        </Button>
      </form>

      <Button type="button" variant="secondary" isPending={isPending} onClick={() => void onGoogle()}>
        Continue with Google
      </Button>

      <p className="text-sm text-on-surface-variant">
        New here?{' '}
        <Link className="font-semibold text-primary underline" href="/signup">
          Create an account
        </Link>
      </p>
      <p className="text-sm text-on-surface-variant">
        <Link className="text-primary underline" href="/guidelines">
          Guidelines &amp; Policy
        </Link>
      </p>
    </div>
  );
}
