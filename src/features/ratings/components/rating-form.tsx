'use client';

import { useRef, useState, type FormEvent } from 'react';

import { PendingButton } from '@/components/ui/pending-button';
import { Textarea } from '@/components/ui/textarea';
import { trimField } from '@/lib/text/trim-field';

import { RATING_COMMENT_MAX_LENGTH } from '../constants';
import { parseRatingDraft, type RatingErrors, type RatingInput } from '../schemas';
import { StarRatingField } from './star-rating-field';

type RatingFormProps = {
  otherName: string;
  isPending: boolean;
  errorMessage: string | null;
  onSubmit: (input: RatingInput) => void;
  onDismiss: () => void;
};

export function RatingForm({
  otherName,
  isPending,
  errorMessage,
  onSubmit,
  onDismiss,
}: RatingFormProps) {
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
      <div className="flex flex-col gap-1">
        <Textarea
          ref={commentRef}
          name="comment"
          label="Comment (optional)"
          value={comment}
          error={errors.comment}
          readOnly={isPending}
          aria-describedby="rating-comment-note rating-comment-count"
          onChange={(event) => {
            setComment(event.target.value);
            setErrors((current) => ({ ...current, comment: undefined }));
          }}
        />
        <div className="flex gap-3 text-xs text-on-surface">
          {/* N-11: only the two people in the booking can read the row. */}
          <p id="rating-comment-note" className="min-w-0 flex-1 wrap-anywhere">
            Only you and {otherName} can read your comment.
          </p>
          <p id="rating-comment-count" className="shrink-0">
            {trimField(comment).length}/{RATING_COMMENT_MAX_LENGTH}
            <span className="sr-only"> characters</span>
          </p>
        </div>
      </div>
      {errorMessage ? (
        <p
          role="alert"
          className="rounded-input bg-error-container px-3 py-2 text-sm text-error-on-container"
        >
          {errorMessage}
        </p>
      ) : null}
      <div className="flex flex-col gap-2 sm:flex-row">
        <PendingButton type="submit" isPending={isPending}>
          {isPending ? 'Sending…' : 'Send rating'}
        </PendingButton>
        <PendingButton variant="outline" isPending={isPending} onClick={onDismiss}>
          Not now
        </PendingButton>
      </div>
    </form>
  );
}
