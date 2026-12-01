'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';

import { useConfirmEligibility } from '../hooks/use-confirm-eligibility';
import { validateEligibility } from '../schemas';

type EligibilityFormProps = {
  userId: string;
};

export function EligibilityForm({ userId }: EligibilityFormProps) {
  const router = useRouter();
  const confirm = useConfirmEligibility(userId);

  const [ageConfirmed, setAgeConfirmed] = useState(false);
  const [policyAccepted, setPolicyAccepted] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<{
    ageConfirmed?: string;
    policyAccepted?: string;
  }>({});

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const errors = validateEligibility({ ageConfirmed, policyAccepted });
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    try {
      await confirm.mutateAsync();
      router.replace(`/profile/${userId}`);
      router.refresh();
    } catch {
      // shown via mutation
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-lg flex-col gap-6 p-4">
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-semibold text-on-surface">Confirm eligibility</h1>
        <p className="text-sm text-on-surface-variant">
          PeerConnect is for college and university students aged 18 or older. This step records
          your confirmation. Eligibility is self-attested — confirmed by you at onboarding.
        </p>
        <p className="text-sm text-on-surface-variant">
          Read the{' '}
          <Link className="font-semibold text-primary underline" href="/guidelines">
            Guidelines &amp; Policy
          </Link>{' '}
          before continuing.
        </p>
      </div>

      <form className="flex flex-col gap-4" onSubmit={onSubmit}>
        <Checkbox
          name="ageConfirmed"
          checked={ageConfirmed}
          onChange={(e) => setAgeConfirmed(e.target.checked)}
          error={fieldErrors.ageConfirmed}
          label="I confirm I am 18 or older and currently enrolled as a college or university student."
        />
        <Checkbox
          name="policyAccepted"
          checked={policyAccepted}
          onChange={(e) => setPolicyAccepted(e.target.checked)}
          error={fieldErrors.policyAccepted}
          label="I have read and acknowledge the Guidelines & Policy, including the data statement."
        />
        {confirm.error ? (
          <p className="text-sm text-error" role="alert">
            {confirm.error.message}
          </p>
        ) : null}
        <Button type="submit" isPending={confirm.isPending}>
          Continue
        </Button>
      </form>
    </div>
  );
}
