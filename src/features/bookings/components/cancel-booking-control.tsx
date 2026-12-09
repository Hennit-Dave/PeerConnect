'use client';

import { useEffect, useRef, useState } from 'react';
import X from 'lucide-react/icons/x';

import { Button } from '@/components/ui/button';
import { PendingButton } from '@/components/ui/pending-button';

type CancelBookingControlProps = {
  isPending: boolean;
  onConfirm: () => void;
};

/** "Cancel this session", then an in-page question before anything is sent (R-02). */
export function CancelBookingControl({ isPending, onConfirm }: CancelBookingControlProps) {
  const [isConfirming, setIsConfirming] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const hasOpenedRef = useRef(false);

  // Focus follows the swap: into the question, then back to the button that opened it.
  useEffect(() => {
    if (isConfirming) {
      hasOpenedRef.current = true;
      panelRef.current?.focus();
    } else if (hasOpenedRef.current) {
      triggerRef.current?.focus();
    }
  }, [isConfirming]);

  if (!isConfirming) {
    return (
      <Button
        ref={triggerRef}
        variant="outline"
        onClick={() => setIsConfirming(true)}
        className="text-sm"
      >
        <X aria-hidden="true" className="size-5 shrink-0" />
        Cancel this session
      </Button>
    );
  }

  return (
    <div
      ref={panelRef}
      tabIndex={-1}
      role="group"
      aria-labelledby="cancel-session-question"
      aria-describedby="cancel-session-effect"
      className="flex w-full flex-col gap-3 rounded-card border border-outline bg-surface-container-lowest p-5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
    >
      <h2 id="cancel-session-question" className="text-base font-semibold text-on-surface">
        Cancel this session?
      </h2>
      <p id="cancel-session-effect" className="text-sm text-on-surface">
        This cannot be undone. The request stays as history.
      </p>
      <div className="flex flex-col gap-2 sm:flex-row">
        <PendingButton
          variant="outline"
          isPending={isPending}
          onClick={() => setIsConfirming(false)}
          className="text-sm"
        >
          Keep it
        </PendingButton>
        <PendingButton
          variant="secondary"
          isPending={isPending}
          onClick={onConfirm}
          className="text-sm"
        >
          {isPending ? 'Cancelling…' : 'Yes, cancel'}
        </PendingButton>
      </div>
    </div>
  );
}
