'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';

import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';

import { useConfirmEligibility } from '../hooks/use-confirm-eligibility';
import { validateEligibility } from '../schemas';

type EligibilityModalProps = {
  userId: string;
};

/**
 * Blocking eligibility dialog (PRD §1 as amended by R-08). Native <dialog> + showModal() gives
 * the top layer, an inert page behind it and focus trapping. It cannot be dismissed: no close
 * button, Escape and backdrop clicks do nothing. The proxy has already withheld the real screen
 * (N-01); after confirming, refreshing the same URL lets it through.
 */
export function EligibilityModal({ userId }: EligibilityModalProps) {
  const router = useRouter();
  const confirm = useConfirmEligibility(userId);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const isLeaving = useRef(false);

  const [ageConfirmed, setAgeConfirmed] = useState(false);
  const [policyAccepted, setPolicyAccepted] = useState(false);
  const [isDone, setIsDone] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<{
    ageConfirmed?: string;
    policyAccepted?: string;
  }>({});

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    isLeaving.current = false;
    if (!dialog.open) dialog.showModal();
    dialog.querySelector<HTMLInputElement>('input[type="checkbox"]')?.focus();
    return () => {
      isLeaving.current = true;
      if (dialog.open) dialog.close();
    };
  }, []);

  // Chrome lets a second Escape close a dialog even when `cancel` was prevented. Reopen it.
  function keepOpen() {
    const dialog = dialogRef.current;
    if (dialog && !isLeaving.current && !dialog.open) dialog.showModal();
  }

  function clearFieldError(field: 'ageConfirmed' | 'policyAccepted') {
    setFieldErrors((prev) => (prev[field] ? { ...prev, [field]: undefined } : prev));
  }

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const errors = validateEligibility({ ageConfirmed, policyAccepted });
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    confirm.mutate(undefined, {
      onSuccess: () => {
        setIsDone(true);
        router.refresh();
      },
    });
  }

  const isBusy = confirm.isPending || isDone;

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="eligibility-title"
      aria-describedby="eligibility-intro"
      onCancel={(event) => event.preventDefault()}
      onClose={keepOpen}
      className="modal-fade-in m-auto w-11/12 overflow-y-auto rounded-modal bg-surface-container-lowest p-6 text-on-surface shadow-modal backdrop:bg-scrim/40 sm:w-full sm:max-w-lg"
    >
      <h1 id="eligibility-title" className="text-2xl font-semibold text-on-surface">
        Confirm eligibility
      </h1>
      <div
        id="eligibility-intro"
        className="mt-2 flex flex-col gap-2 text-sm text-on-surface-variant"
      >
        <p>
          PeerConnect is for college and university students aged 18 or older. This step records
          your confirmation. Eligibility is self-attested — confirmed by you when you first sign in.
        </p>
        <p>
          Read the{' '}
          <Link
            className="font-semibold text-primary underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            href="/guidelines"
            target="_blank"
            rel="noopener noreferrer"
          >
            Guidelines &amp; Policy
            <span className="sr-only"> (opens in a new tab)</span>
          </Link>{' '}
          before continuing.
        </p>
      </div>

      <form method="post" className="mt-4 flex flex-col gap-4" onSubmit={onSubmit} noValidate>
        <div className="flex flex-col gap-2 rounded-card bg-surface-container-low p-3">
          <Checkbox
            name="ageConfirmed"
            checked={ageConfirmed}
            disabled={isBusy}
            onChange={(e) => {
              const isChecked = e.target.checked;
              setAgeConfirmed(isChecked);
              if (isChecked) clearFieldError('ageConfirmed');
            }}
            error={fieldErrors.ageConfirmed}
            label="I confirm I am 18 or older and currently enrolled as a college or university student."
          />
          <Checkbox
            name="policyAccepted"
            checked={policyAccepted}
            disabled={isBusy}
            onChange={(e) => {
              const isChecked = e.target.checked;
              setPolicyAccepted(isChecked);
              if (isChecked) clearFieldError('policyAccepted');
            }}
            error={fieldErrors.policyAccepted}
            label="I have read and acknowledge the Guidelines & Policy, including the data statement."
          />
        </div>
        {confirm.error ? (
          <p className="text-sm text-error-on-container" role="alert">
            {confirm.error.message}
          </p>
        ) : null}
        <Button type="submit" isPending={isBusy}>
          Continue
        </Button>
      </form>
    </dialog>
  );
}
