import type { Ref } from 'react';

import { PendingButton } from '@/components/ui/pending-button';

type SaveControlsProps = {
  isPending: boolean;
  errorMessage: string | null;
  savedCount: number | null;
  buttonRef: Ref<HTMLButtonElement>;
};

function savedMessage(count: number): string {
  if (count === 1) return 'Saved. You have 1 open slot in the next 14 days.';
  return `Saved. You have ${count} open slots in the next 14 days.`;
}

export function SaveControls({
  isPending,
  errorMessage,
  savedCount,
  buttonRef,
}: SaveControlsProps) {
  const status = savedCount === null ? '' : savedMessage(savedCount);

  return (
    <>
      {errorMessage ? (
        <p role="alert" className="text-sm text-error-on-container">
          {errorMessage}
        </p>
      ) : null}
      {/* Always mounted: a live region added together with its text is often not announced. */}
      <p role="status" className={status ? 'text-sm text-on-surface' : 'sr-only'}>
        {status}
      </p>
      <PendingButton ref={buttonRef} type="submit" isPending={isPending}>
        {isPending ? 'Saving' : 'Save availability'}
      </PendingButton>
    </>
  );
}
