'use client';

import { useRouter } from 'next/navigation';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { PasswordInput } from '@/components/ui/password-input';
import { TextLink } from '@/components/ui/text-link';
import { trimField, trimOnBlur } from '@/lib/text/trim-field';

import { authAppOrigin } from '../app-origin';
import { useAutofillSync } from '../hooks/use-autofill-sync';
import { useGoogleSignIn } from '../hooks/use-google-sign-in';
import { useLoginFormState } from '../hooks/use-login-form-state';
import { useSignIn } from '../hooks/use-sign-in';
import type { LinkResult } from '../login-view';
import { validateSignInForm } from '../schemas';

import { GoogleButton } from './google-button';
import { LinkNotice } from './link-notice';

type LoginFormProps = {
  nextPath: string;
  forgotHref: string;
  linkResult: LinkResult;
};

export function LoginForm({ nextPath, forgotHref, linkResult }: LoginFormProps) {
  const router = useRouter();

  const signIn = useSignIn();
  const google = useGoogleSignIn();
  const form = useLoginFormState();
  const formRef = useAutofillSync({
    email: { value: form.email, set: form.changeEmail },
    password: { value: form.password, set: form.setPassword },
  });

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    // Read the live DOM values so autofill that raised no event is still seen.
    const formData = new FormData(event.currentTarget);
    const email = trimField(String(formData.get('email') ?? form.email));
    const password = trimField(String(formData.get('password') ?? form.password));
    form.commitEmail(email);
    form.setPassword(password);

    // Enter inside a field must do nothing while Sign in is disabled.
    if (Object.keys(validateSignInForm({ email, password })).length > 0) return;

    signIn.mutate(
      { email, password },
      {
        onSuccess: () => {
          form.setPassword('');
          router.replace(nextPath);
          router.refresh();
        },
      },
    );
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
    <section className="flex flex-col gap-6">
      <div className="flex flex-col gap-1 text-center">
        <h1 className="text-2xl font-semibold text-on-surface">Sign in</h1>
        <p className="text-sm text-on-surface-variant">Welcome back.</p>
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
        <LinkNotice result={linkResult} />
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
        <PasswordInput
          label="Password"
          name="password"
          autoComplete="current-password"
          value={form.password}
          onChange={(e) => form.setPassword(e.target.value)}
          onBlur={trimOnBlur(form.setPassword)}
          required
        />
        <TextLink href={forgotHref} weight="normal" className="self-end text-sm">
          Forgot password?
        </TextLink>
        {formError ? (
          <p className="text-sm text-error-on-container" role="alert">
            {formError}
          </p>
        ) : null}
        <Button type="submit" isPending={isPending} disabled={!form.canSubmit}>
          Sign in
        </Button>
      </form>

      <p className="flex flex-wrap items-center justify-center gap-x-1 text-sm text-on-surface-variant">
        <span>New here?</span>
        <TextLink href="/signup">Create an account</TextLink>
      </p>
    </section>
  );
}
