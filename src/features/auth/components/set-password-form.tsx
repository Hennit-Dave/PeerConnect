'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

import { Button } from '@/components/ui/button';
import { PasswordInput } from '@/components/ui/password-input';
import { TextLink } from '@/components/ui/text-link';
import { trimField, trimOnBlur } from '@/lib/text/trim-field';

import { useAutofillSync } from '../hooks/use-autofill-sync';
import { useHasSession } from '../hooks/use-has-session';
import { useUpdatePassword } from '../hooks/use-update-password';
import { loginHref } from '../login-view';
import { validateNewPassword, type NewPasswordErrors } from '../schemas';

import { PasswordRequirements } from './password-requirements';

type SetPasswordFormProps = {
  nextPath: string;
};

/**
 * Set-new-password view. The reset link has already created a session through
 * /auth/callback. Where the user goes next is left to the proxy: with eligibility not yet
 * confirmed, the proxy rewrites the next screen to the eligibility modal (N-01, R-08).
 */
export function SetPasswordForm({ nextPath }: SetPasswordFormProps) {
  const router = useRouter();
  const session = useHasSession();
  const update = useUpdatePassword();

  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [fieldErrors, setFieldErrors] = useState<NewPasswordErrors>({});
  const formRef = useAutofillSync({
    password: { value: password, set: setPassword },
    confirm: { value: confirm, set: setConfirm },
  });

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const nextPassword = trimField(String(formData.get('password') ?? password));
    const nextConfirm = trimField(String(formData.get('confirm') ?? confirm));
    setPassword(nextPassword);
    setConfirm(nextConfirm);

    const errors = validateNewPassword({ password: nextPassword, confirm: nextConfirm });
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    update.mutate(
      { password: nextPassword },
      {
        onSuccess: () => {
          // Clearing the fields also puts both show/hide toggles back to hidden.
          setPassword('');
          setConfirm('');
          router.replace(nextPath);
          router.refresh();
        },
      },
    );
  }

  if (session.isPending) {
    return (
      <p role="status" className="text-center text-sm text-on-surface-variant">
        Checking your reset link…
      </p>
    );
  }

  if (session.isError) {
    return (
      <section className="flex flex-col gap-4 text-center">
        <h1 className="text-2xl font-semibold text-on-surface">We could not check your link</h1>
        <p className="text-sm text-error-on-container" role="alert">
          {session.error.message}
        </p>
        <Button type="button" variant="outline" onClick={() => void session.refetch()}>
          Try again
        </Button>
      </section>
    );
  }

  if (!session.data) {
    return (
      <section className="flex flex-col gap-4 text-center">
        <h1 className="text-2xl font-semibold text-on-surface">This reset link has expired</h1>
        <p className="text-sm text-on-surface-variant">
          Reset links work once and expire after a while. Request a new one to continue.
        </p>
        <TextLink href={loginHref('forgot', nextPath)} className="self-center">
          Request a new link
        </TextLink>
        <TextLink href={loginHref('sign-in', nextPath)} weight="normal" className="self-center">
          Back to log in
        </TextLink>
      </section>
    );
  }

  return (
    <section className="flex flex-col gap-6">
      <div className="flex flex-col gap-1 text-center">
        <h1 className="text-2xl font-semibold text-on-surface">Set a new password</h1>
        <p className="text-sm text-on-surface-variant">Choose a new password for your account.</p>
      </div>

      <form
        ref={formRef}
        method="post"
        className="flex flex-col gap-4"
        onSubmit={onSubmit}
        noValidate
      >
        <div>
          <PasswordInput
            label="New password"
            name="password"
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            onBlur={trimOnBlur(setPassword)}
            error={fieldErrors.password}
            aria-describedby="new-password-requirements"
            required
          />
          <PasswordRequirements id="new-password-requirements" password={password} />
        </div>
        <PasswordInput
          label="Confirm new password"
          name="confirm"
          autoComplete="new-password"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          onBlur={trimOnBlur(setConfirm)}
          error={fieldErrors.confirm}
          required
        />
        {update.error ? (
          <p className="text-sm text-error-on-container" role="alert">
            {update.error.message}
          </p>
        ) : null}
        <Button type="submit" isPending={update.isPending}>
          Save new password
        </Button>
      </form>
    </section>
  );
}
