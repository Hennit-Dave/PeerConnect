'use client';

import CircleCheck from 'lucide-react/icons/circle-check';
import { useEffect, useId, useRef, type KeyboardEvent, type ReactNode } from 'react';

import { PendingButton } from './pending-button';

/** How long the done message stays up before the dialog closes itself. */
const DONE_MESSAGE_MS = 1800;

type ModalDialogProps = {
  title: string;
  /** While true the dialog cannot be closed: the answer comes first. */
  isPending: boolean;
  /** Replaces the content once the action worked. The dialog then closes itself. */
  doneMessage: string | null;
  /** Called after every way out. The dialog is closed by then, so focus can go to the page. */
  onClose: () => void;
  children: ReactNode;
};

/**
 * A native modal dialog lets Tab step out to the browser's own controls. This keeps it on the
 * dialog's controls instead. A radio group is one Tab stop, so any of its radios counts as first.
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
 * The app's dialog. Native <dialog> + showModal() gives the top layer, an inert page behind it
 * and Escape to close. Every way out goes through the dialog's own close event.
 */
export function ModalDialog({
  title,
  isPending,
  doneMessage,
  onClose,
  children,
}: ModalDialogProps) {
  const titleId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const doneRef = useRef<HTMLParagraphElement>(null);
  const isDone = doneMessage !== null;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (!dialog.open) dialog.showModal();
    return () => dialog.close();
  }, []);

  useEffect(() => {
    if (!isDone) return;
    // The pressed button is gone, so focus goes to the sentence that replaced the content.
    doneRef.current?.focus();
    const timer = setTimeout(() => dialogRef.current?.close(), DONE_MESSAGE_MS);
    return () => clearTimeout(timer);
  }, [isDone]);

  // The close event arrives late. Strict mode closes and reopens the dialog when it mounts, so
  // an event that finds the dialog open again is stale.
  function handleClose() {
    if (!dialogRef.current?.open) onClose();
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onCancel={(event) => {
        // Nothing to take back once the request is on its way. Its answer comes first.
        if (isPending) event.preventDefault();
      }}
      onClose={handleClose}
      onKeyDown={keepTabInside}
      className="modal-fade-in m-auto w-11/12 overflow-y-auto rounded-modal bg-surface-container-lowest p-6 text-on-surface shadow-modal backdrop:bg-scrim/40 sm:w-full sm:max-w-lg"
    >
      <h2 id={titleId} className="text-xl font-semibold wrap-anywhere text-on-surface">
        {title}
      </h2>
      {isDone ? (
        <p
          ref={doneRef}
          tabIndex={-1}
          className="mt-4 flex items-center gap-2 rounded-card bg-success-container p-4 text-success-on-container focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          <CircleCheck aria-hidden="true" className="size-5 shrink-0" />
          <span className="min-w-0 wrap-anywhere">{doneMessage}</span>
        </p>
      ) : (
        children
      )}
    </dialog>
  );
}

type ModalDismissButtonProps = {
  isPending: boolean;
  children: ReactNode;
};

/** The "no, thanks" button inside a ModalDialog. It leaves the same way Escape does. */
export function ModalDismissButton({ isPending, children }: ModalDismissButtonProps) {
  return (
    <PendingButton
      variant="outline"
      isPending={isPending}
      onClick={(event) => event.currentTarget.closest('dialog')?.close()}
    >
      {children}
    </PendingButton>
  );
}
