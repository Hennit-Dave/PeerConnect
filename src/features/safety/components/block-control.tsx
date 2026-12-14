'use client';

import Ban from 'lucide-react/icons/ban';
import CircleCheck from 'lucide-react/icons/circle-check';
import { useRef, useState } from 'react';

import { ErrorState } from '@/components/ui/error-state';
import { FormError } from '@/components/ui/form-error';
import { ModalDialog } from '@/components/ui/modal-dialog';
import { PendingButton } from '@/components/ui/pending-button';

import { useChangeBlock } from '../hooks/use-change-block';
import { useOwnBlock } from '../hooks/use-own-block';
import { BlockConfirmation } from './block-confirmation';

type BlockControlProps = {
  viewerId: string;
  person: { id: string; name: string };
};

/** "Block" with a question first, or "Unblock" at once when the viewer blocked them (R-12). */
export function BlockControl({ viewerId, person }: BlockControlProps) {
  const [isOpen, setIsOpen] = useState(false);
  const ownBlock = useOwnBlock(viewerId, person.id);
  const { block, unblock } = useChangeBlock(viewerId, person.id);
  // Closes the gap before the pending state renders (CS-05).
  const isSendingRef = useRef(false);
  // One button for both, so focus stays on it when the label changes.
  const buttonRef = useRef<HTMLButtonElement>(null);

  function send(change: typeof block) {
    if (isSendingRef.current) return;
    isSendingRef.current = true;
    change.mutate(undefined, {
      onSettled: () => {
        isSendingRef.current = false;
      },
    });
  }

  function close() {
    if (!block.isPending) block.reset();
    setIsOpen(false);
    buttonRef.current?.focus();
  }

  function press() {
    if (ownBlock.data) {
      send(unblock);
      return;
    }
    unblock.reset();
    setIsOpen(true);
  }

  if (ownBlock.data === undefined && ownBlock.isError) {
    return <ErrorState message={ownBlock.error.message} onRetry={() => void ownBlock.refetch()} />;
  }

  const isLoading = ownBlock.data === undefined;
  const label = ownBlock.data ? 'Unblock' : 'Block';

  return (
    <>
      <PendingButton
        ref={buttonRef}
        variant="outline"
        isPending={isLoading || unblock.isPending}
        onClick={press}
        className="text-sm"
      >
        <Ban aria-hidden="true" className="size-5 shrink-0" />
        <span>
          {isLoading ? 'Loading…' : label}
          <span className="sr-only"> {person.name}</span>
        </span>
      </PendingButton>
      {/* Always mounted: a live region added together with its text is often not announced. */}
      <p
        role="status"
        className={
          unblock.isSuccess
            ? 'flex w-full items-center justify-center gap-2 rounded-input bg-success-container px-3 py-2 text-sm text-success-on-container'
            : 'sr-only'
        }
      >
        {unblock.isSuccess ? (
          <>
            <CircleCheck aria-hidden="true" className="size-5 shrink-0" />
            <span className="min-w-0 wrap-anywhere">You unblocked {person.name}.</span>
          </>
        ) : null}
      </p>
      <FormError message={unblock.error?.message ?? null} />
      {isOpen ? (
        <ModalDialog
          title={`Block ${person.name}?`}
          isPending={block.isPending}
          doneMessage={block.isSuccess ? `You blocked ${person.name}.` : null}
          onClose={close}
        >
          <BlockConfirmation
            personName={person.name}
            isPending={block.isPending}
            errorMessage={block.error?.message ?? null}
            onConfirm={() => send(block)}
          />
        </ModalDialog>
      ) : null}
    </>
  );
}
