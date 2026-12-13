'use client';

import CircleCheck from 'lucide-react/icons/circle-check';
import { useEffect, useRef, type KeyboardEvent } from 'react';

import { RATING_THANKS_MS } from '../constants';
import type { RatingInput } from '../schemas';
import { RatingForm } from './rating-form';

type RatingModalProps = {
  otherName: string;
  isPending: boolean;
  isSaved: boolean;
  errorMessage: string | null;
  onSubmit: (input: RatingInput) => void;
  /** Called after Escape, "Not now" or the thanks. The parent moves focus back to the page. */
  onClose: () => void;
};

/**
 * A native modal dialog lets Tab step out to the browser's own controls. This keeps it on the
 * dialog's controls instead. The five stars are one Tab stop, so any of them counts as first.
 */
function keepTabInside(event: KeyboardEvent<HTMLDialogElement>) {
  if (event.key !== 'Tab') return;
  const controls = [
    ...event.currentTarget.querySelectorAll<HTMLElement>(
      'input:enabled, textarea:enabled, button:enabled',
    ),
  ];
  const last = controls.at(-1);
  const first = controls.find((control) => control.matches(':checked')) ?? controls[0];
  const active = document.activeElement;
  const isAtStart = active === first || Boolean(active?.matches('input[type="radio"]'));

  if (!first || !last) {
    event.preventDefault();
  } else if (event.shiftKey && isAtStart) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && active === last) {
    event.preventDefault();
    first.focus();
  }
}

/**
 * PRD §11. Native <dialog> + showModal() gives the top layer, an inert page behind it and
 * Escape to close. Every way out goes through the dialog's own close event.
 */
export function RatingModal({
  otherName,
  isPending,
  isSaved,
  errorMessage,
  onSubmit,
  onClose,
}: RatingModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const thanksRef = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (!dialog.open) dialog.showModal();
    return () => dialog.close();
  }, []);

  useEffect(() => {
    if (!isSaved) return;
    // The pressed button is gone, so focus goes to the sentence that replaced the form.
    thanksRef.current?.focus();
    const timer = setTimeout(() => dialogRef.current?.close(), RATING_THANKS_MS);
    return () => clearTimeout(timer);
  }, [isSaved]);

  // The close event arrives late. Strict mode closes and reopens the dialog when it mounts, so
  // an event that finds the dialog open again is stale.
  function handleClose() {
    if (!dialogRef.current?.open) onClose();
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="rating-title"
      onCancel={(event) => {
        // Nothing to take back once the rating is on its way. Its answer comes first.
        if (isPending) event.preventDefault();
      }}
      onClose={handleClose}
      onKeyDown={keepTabInside}
      className="modal-fade-in m-auto w-11/12 overflow-y-auto rounded-modal bg-surface-container-lowest p-6 text-on-surface shadow-modal backdrop:bg-scrim/40 sm:w-full sm:max-w-lg"
    >
      <h2 id="rating-title" className="text-xl font-semibold wrap-anywhere text-on-surface">
        Rate your session with {otherName}
      </h2>
      {isSaved ? (
        <p
          ref={thanksRef}
          tabIndex={-1}
          className="mt-4 flex items-center gap-2 rounded-card bg-success-container p-4 text-success-on-container focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          <CircleCheck aria-hidden="true" className="size-5 shrink-0" />
          Thanks. Your rating is saved.
        </p>
      ) : (
        <RatingForm
          otherName={otherName}
          isPending={isPending}
          errorMessage={errorMessage}
          onSubmit={onSubmit}
          onDismiss={() => dialogRef.current?.close()}
        />
      )}
    </dialog>
  );
}
