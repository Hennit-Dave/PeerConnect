'use client';

import Star from 'lucide-react/icons/star';
import { useSearchParams } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';

import { Button } from '@/components/ui/button';
import { ErrorState } from '@/components/ui/error-state';

import { RATE_PARAM } from '../constants';
import { useOwnRating } from '../hooks/use-own-rating';
import { useSubmitRating } from '../hooks/use-submit-rating';
import { starsLabel, type RatingInput } from '../schemas';
import { RatingModal } from './rating-modal';

type BookingRatingProps = {
  viewerId: string;
  bookingId: string;
  other: { id: string; name: string };
};

/** Takes `rate` out of the address, so a refresh does not open the dialog again. */
function removeRateParam() {
  const url = new URL(window.location.href);
  if (!url.searchParams.has(RATE_PARAM)) return;
  url.searchParams.delete(RATE_PARAM);
  window.history.replaceState(null, '', `${url.pathname}${url.search}`);
}

/**
 * Rating on a completed session (PRD §11): the dialog after a call, the button that opens it
 * later, then what the viewer gave. The rating they received is never shown here, because only
 * the average on a profile is public.
 */
export function BookingRating({ viewerId, bookingId, other }: BookingRatingProps) {
  const searchParams = useSearchParams();
  const [isOpen, setIsOpen] = useState(() => searchParams.get(RATE_PARAM) === '1');
  const ownRating = useOwnRating(viewerId, bookingId);
  const submitRating = useSubmitRating(viewerId, bookingId, other.id);
  const isSendingRef = useRef(false);
  const shouldReturnFocusRef = useRef(false);
  const rateButtonRef = useRef<HTMLButtonElement>(null);
  const resultRef = useRef<HTMLParagraphElement>(null);

  // Whichever of the two is on the page now: the button, or the result that replaced it.
  useEffect(() => {
    if (isOpen || !shouldReturnFocusRef.current) return;
    shouldReturnFocusRef.current = false;
    (resultRef.current ?? rateButtonRef.current)?.focus();
  }, [isOpen]);

  function close() {
    shouldReturnFocusRef.current = true;
    // Chrome closes a dialog on a second Escape even while a rating is on its way. That one keeps
    // running, and its answer shows on the page or when the dialog is opened again.
    if (!submitRating.isPending) submitRating.reset();
    removeRateParam();
    setIsOpen(false);
  }

  function submit(input: RatingInput) {
    // The ref closes the gap before the pending state renders (CS-05).
    if (isSendingRef.current) return;
    isSendingRef.current = true;
    submitRating.mutate(input, {
      onSettled: () => {
        isSendingRef.current = false;
      },
    });
  }

  if (ownRating.data === undefined) {
    return ownRating.isError ? (
      <ErrorState message={ownRating.error.message} onRetry={() => void ownRating.refetch()} />
    ) : (
      <p className="text-sm text-on-surface-variant" aria-busy="true">
        Loading your rating…
      </p>
    );
  }

  // Stays up for its own thanks or "already rated" message after a rating exists.
  const isModalShown = isOpen && (ownRating.data === null || !submitRating.isIdle);

  return (
    <div>
      {ownRating.data ? (
        <p
          ref={resultRef}
          tabIndex={-1}
          className="flex items-center gap-2 text-base text-on-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          <Star
            aria-hidden="true"
            className="size-5 shrink-0 fill-warning text-warning-on-container"
          />
          You rated this session {starsLabel(ownRating.data.stars)}
        </p>
      ) : (
        <Button
          ref={rateButtonRef}
          onClick={() => setIsOpen(true)}
          className="max-w-full py-2 text-sm"
        >
          <Star aria-hidden="true" className="size-5 shrink-0" />
          <span className="wrap-anywhere">Rate {other.name}</span>
        </Button>
      )}
      {isModalShown ? (
        <RatingModal
          otherName={other.name}
          isPending={submitRating.isPending}
          isSaved={submitRating.isSuccess}
          errorMessage={submitRating.error?.message ?? null}
          onSubmit={submit}
          onClose={close}
        />
      ) : null}
    </div>
  );
}
