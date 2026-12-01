'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { TextLink } from '@/components/ui/text-link';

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
    <section className="flex flex-col gap-6 rounded-card bg-surface-container-lowest p-4 shadow-card">
      <div className="flex flex-col gap-1">
        <p className="text-sm font-semibold text-on-surface">PeerConnect</p>
        <h1 className="text-2xl font-semibold text-on-surface">Sign in</h1>
        <p className="text-sm text-on-surface-variant">Welcome back.</p>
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

      <div className="flex flex-col gap-1">
        <p className="flex flex-wrap items-center gap-x-1 text-sm text-on-surface-variant">
          <span>New here?</span>
          <TextLink href="/signup">Create an account</TextLink>
        </p>
        <TextLink href="/" weight="normal">
          What is PeerConnect?
        </TextLink>
        <TextLink href="/guidelines" weight="normal">
          Guidelines &amp; Policy
        </TextLink>
      </div>
    </section>
  );
}
