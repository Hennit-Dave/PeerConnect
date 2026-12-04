import type { MouseEvent, Ref } from 'react';

import { Button } from '@/components/ui/button';

type SaveControlsProps = {
  isPending: boolean;
  errorMessage: string | null;
  savedCount: number | null;
  buttonRef: Ref<HTMLButtonElement>;
};

// A disabled button loses focus, so a pending save is marked with aria-disabled instead.
const PENDING_CLASS =
  'aria-disabled:cursor-not-allowed aria-disabled:bg-surface-container-high aria-disabled:text-on-surface-variant aria-disabled:active:scale-100';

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

  function ignoreWhilePending(event: MouseEvent<HTMLButtonElement>) {
    if (isPending) event.preventDefault();
  }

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
      <Button
        ref={buttonRef}
        type="submit"
        aria-disabled={isPending}
        aria-busy={isPending}
        onClick={ignoreWhilePending}
        className={PENDING_CLASS}
      >
        {isPending ? 'Saving' : 'Save availability'}
      </Button>
    </>
  );
}
