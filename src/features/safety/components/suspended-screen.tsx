'use client';

import LogOut from 'lucide-react/icons/log-out';
import { useEffect, useRef } from 'react';

import { FormError } from '@/components/ui/form-error';
import { PendingButton } from '@/components/ui/pending-button';
import { useSignOut } from '@/features/auth/hooks/use-sign-out';

/** PRD §12, R-05: all a suspended person sees. This screen is the notice. */
export function SuspendedScreen() {
  const signOut = useSignOut();
  const headingRef = useRef<HTMLHeadingElement>(null);

  // It can replace a screen the person was using, so focus follows.
  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-lg flex-col items-center justify-center gap-6 p-4 text-center">
      <h1
        ref={headingRef}
        tabIndex={-1}
        className="text-2xl font-semibold text-on-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
      >
        Your account has been suspended
      </h1>
      <PendingButton
        variant="outline"
        isPending={signOut.isPending}
        onClick={() => signOut.mutate()}
      >
        <LogOut aria-hidden="true" className="size-5 shrink-0" />
        Sign out
      </PendingButton>
      <FormError message={signOut.error?.message ?? null} />
    </div>
  );
}
