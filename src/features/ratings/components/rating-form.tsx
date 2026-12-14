'use client';

import { useRef, useState, type FormEvent } from 'react';

import { CountedTextarea } from '@/components/ui/counted-textarea';
import { FormError } from '@/components/ui/form-error';
import { ModalDismissButton } from '@/components/ui/modal-dialog';
import { PendingButton } from '@/components/ui/pending-button';

import { RATING_COMMENT_MAX_LENGTH } from '../constants';
import { parseRatingDraft, type RatingErrors, type RatingInput } from '../schemas';
import { StarRatingField } from './star-rating-field';

type RatingFormProps = {
  otherName: string;
  isPending: boolean;
  errorMessage: string | null;
  onSubmit: (input: RatingInput) => void;
};

export function RatingForm({ otherName, isPending, errorMessage, onSubmit }: RatingFormProps) {
  const [stars, setStars] = useState<number | null>(null);
  const [comment, setComment] = useState('');
  const [errors, setErrors] = useState<RatingErrors>({});
  const firstStarRef = useRef<HTMLInputElement>(null);
  const commentRef = useRef<HTMLTextAreaElement>(null);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isPending) return;

    const parsed = parseRatingDraft({ stars, comment });
    if (parsed.ok) {
      setErrors({});
      onSubmit(parsed.value);
      return;
    }
    setErrors(parsed.errors);
    if (parsed.errors.stars) firstStarRef.current?.focus();
    else commentRef.current?.focus();
  }

  return (
    <form method="post" className="mt-4 flex flex-col gap-4" onSubmit={submit} noValidate>
      <StarRatingField
        value={stars}
        error={errors.stars}
        isDisabled={isPending}
        firstStarRef={firstStarRef}
        onChange={(next) => {
          setStars(next);
          setErrors((current) => ({ ...current, stars: undefined }));
        }}
      />
      <CountedTextarea
        ref={commentRef}
        id="rating-comment"
        name="comment"
        label="Comment (optional)"
        value={comment}
        maxLength={RATING_COMMENT_MAX_LENGTH}
        // N-11: only the two people in the booking can read the row.
        note={`Only you and ${otherName} can read your comment.`}
        error={errors.comment}
        readOnly={isPending}
        onChange={(event) => {
          setComment(event.target.value);
          setErrors((current) => ({ ...current, comment: undefined }));
        }}
      />
      <FormError message={errorMessage} />
      <div className="flex flex-col gap-2 sm:flex-row">
        <PendingButton type="submit" isPending={isPending}>
          {isPending ? 'Sending…' : 'Send rating'}
        </PendingButton>
        <ModalDismissButton isPending={isPending}>Not now</ModalDismissButton>
      </div>
    </form>
  );
}
