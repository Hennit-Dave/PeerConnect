'use client';

import Link from 'next/link';
import { useRef, useState, type ReactNode } from 'react';

import { Button } from '@/components/ui/button';
import { ButtonLink } from '@/components/ui/button-link';
import { StatusBadge } from '@/components/ui/status-badge';

import { ClaimRequestError } from '../error-messages';
import type { RequestDetail } from '../queries';

import { BookingSummary } from './booking-summary';
import { ClaimedOwnerStep } from './claimed-owner-step';

type RequestActionPanelProps = {
  detail: RequestDetail;
  viewerId: string;
  hasJustClaimed: boolean;
  isClaimPending: boolean;
  claimError: Error | null;
  isCancelPending: boolean;
  cancelError: Error | null;
  onClaim: () => void;
  onCancel: () => void;
};

const OUTLINE_LINK_CLASS =
  'inline-flex min-h-11 w-full items-center justify-center rounded-button border border-outline bg-surface-container-lowest px-4 text-sm font-semibold text-on-surface hover:bg-surface-container-high focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary';

const SECONDARY_LINK_CLASS =
  'inline-flex min-h-11 w-full items-center justify-center rounded-button bg-secondary px-4 text-sm font-semibold text-secondary-on hover:brightness-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary';

function ActionCard({ children }: { children: ReactNode }) {
  return (
    <aside
      aria-labelledby="request-actions-heading"
      className="flex w-full shrink-0 flex-col gap-4 rounded-card border border-outline-variant bg-surface-container-lowest p-5 shadow-card md:w-60"
    >
      <h2 id="request-actions-heading" className="text-sm font-semibold text-on-surface">
        Next step
      </h2>
      {children}
    </aside>
  );
}

function ViewBookingLink({ bookingId }: { bookingId: string }) {
  return (
    <ButtonLink href={`/bookings/${bookingId}`} variant="outline" className="w-full text-sm">
      View booking
    </ButtonLink>
  );
}

function CancelRequestControl({
  isCancelPending,
  cancelError,
  onCancel,
}: {
  isCancelPending: boolean;
  cancelError: Error | null;
  onCancel: () => void;
}) {
  const [isConfirmingCancel, setIsConfirmingCancel] = useState(false);
  const cancelTriggerRef = useRef<HTMLButtonElement>(null);
  const confirmYesRef = useRef<HTMLButtonElement>(null);

  function openConfirm() {
    setIsConfirmingCancel(true);
    requestAnimationFrame(() => {
      confirmYesRef.current?.focus();
    });
  }

  function closeConfirm() {
    setIsConfirmingCancel(false);
    requestAnimationFrame(() => {
      cancelTriggerRef.current?.focus();
    });
  }

  return (
    <ActionCard>
      {cancelError ? (
        <p
          role="alert"
          className="rounded-card bg-error-container p-3 text-sm text-error-on-container"
        >
          {cancelError.message}
        </p>
      ) : null}

      {isConfirmingCancel ? (
        <div className="flex flex-col gap-3">
          <p className="text-sm text-on-surface">
            Cancel this request? Tutors will no longer see it.
          </p>
          <Button
            ref={confirmYesRef}
            type="button"
            variant="secondary"
            isPending={isCancelPending}
            onClick={onCancel}
            className="w-full"
          >
            {isCancelPending ? 'Cancelling…' : 'Yes, cancel request'}
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={isCancelPending}
            onClick={closeConfirm}
            className="w-full"
          >
            Keep it
          </Button>
        </div>
      ) : (
        <Button
          ref={cancelTriggerRef}
          type="button"
          variant="outline"
          onClick={openConfirm}
          className="w-full"
        >
          Cancel request
        </Button>
      )}
    </ActionCard>
  );
}

export function RequestActionPanel({
  detail,
  viewerId,
  hasJustClaimed,
  isClaimPending,
  claimError,
  isCancelPending,
  cancelError,
  onClaim,
  onCancel,
}: RequestActionPanelProps) {
  const isOwner = detail.requesterId === viewerId;
  const isBookingTutor = detail.booking?.tutorId === viewerId;
  const canRetryClaim = claimError instanceof ClaimRequestError && claimError.canRetry;

  if (!isOwner && (hasJustClaimed || (detail.status === 'claimed' && isBookingTutor))) {
    return (
      <ActionCard>
        <BookingSummary
          booking={detail.booking}
          waiting={
            <p className="text-sm text-on-surface">
              You claimed this request. The requester will pick a time next.
            </p>
          }
        />
        {detail.booking ? <ViewBookingLink bookingId={detail.booking.id} /> : null}
        <Link href="/requests" className={OUTLINE_LINK_CLASS}>
          Back to open requests
        </Link>
      </ActionCard>
    );
  }

  if (!isOwner && detail.status === 'open') {
    return (
      <ActionCard>
        <p className="text-sm text-on-surface-variant">
          Claiming creates a booking and notifies the requester.
        </p>
        {claimError ? (
          <div
            role="alert"
            className="flex flex-col gap-2 rounded-card bg-error-container p-3 text-sm text-error-on-container"
          >
            <p>{claimError.message}</p>
            {canRetryClaim ? (
              <Button type="button" variant="secondary" onClick={onClaim}>
                Try again
              </Button>
            ) : null}
          </div>
        ) : null}
        <Button
          type="button"
          variant="primary"
          isPending={isClaimPending}
          onClick={onClaim}
          className="w-full"
        >
          {isClaimPending ? 'Claiming…' : 'Claim this request'}
        </Button>
      </ActionCard>
    );
  }

  if (isOwner && detail.status === 'open') {
    return (
      <CancelRequestControl
        isCancelPending={isCancelPending}
        cancelError={cancelError}
        onCancel={onCancel}
      />
    );
  }

  if (isOwner && detail.status === 'claimed') {
    return (
      <ActionCard>
        {cancelError ? (
          <p
            role="alert"
            className="rounded-card bg-error-container p-3 text-sm text-error-on-container"
          >
            {cancelError.message}
          </p>
        ) : null}
        <ClaimedOwnerStep requestId={detail.id} booking={detail.booking} />
        {detail.booking ? <ViewBookingLink bookingId={detail.booking.id} /> : null}
      </ActionCard>
    );
  }

  return (
    <ActionCard>
      <div>
        <StatusBadge status={detail.status} />
      </div>
      <p className="text-sm text-on-surface">
        {detail.status === 'cancelled'
          ? 'You cancelled this request.'
          : 'This request has expired.'}
      </p>
      <Link href="/requests/new" className={SECONDARY_LINK_CLASS}>
        Post a new request
      </Link>
    </ActionCard>
  );
}
