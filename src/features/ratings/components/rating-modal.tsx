'use client';

import { ModalDialog } from '@/components/ui/modal-dialog';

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

/** PRD §11: stars and an optional comment, right after a session. */
export function RatingModal({
  otherName,
  isPending,
  isSaved,
  errorMessage,
  onSubmit,
  onClose,
}: RatingModalProps) {
  return (
    <ModalDialog
      title={`Rate your session with ${otherName}`}
      isPending={isPending}
      doneMessage={isSaved ? 'Thanks. Your rating is saved.' : null}
      onClose={onClose}
    >
      <RatingForm
        otherName={otherName}
        isPending={isPending}
        errorMessage={errorMessage}
        onSubmit={onSubmit}
      />
    </ModalDialog>
  );
}
