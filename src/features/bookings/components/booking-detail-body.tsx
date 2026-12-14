'use client';

import { useEffect, useRef, useState } from 'react';

import { ButtonLink } from '@/components/ui/button-link';
import { displayName } from '@/features/profile/display-name';
import { PersonSafetyActions } from '@/features/safety/components/person-safety-actions';

import type { useCancelBooking } from '../hooks/use-cancel-booking';
import type { useRescheduleBooking } from '../hooks/use-reschedule-booking';
import type { ParticipantBooking } from '../queries';
import { rescheduleOption } from '../reschedule-option';
import { BookingCard } from './booking-card';
import { CancelBookingControl } from './cancel-booking-control';
import { RescheduleControl } from './reschedule-control';
import { ReschedulePanel } from './reschedule-panel';

type BookingDetailBodyProps = {
  booking: ParticipantBooking;
  viewerId: string;
  /** Open the picker straight away, as the Reschedule action on `/bookings` asks. */
  shouldOpenReschedule: boolean;
  cancelBooking: ReturnType<typeof useCancelBooking>;
  rescheduleBooking: ReturnType<typeof useRescheduleBooking>;
};

/** The session card with its Reschedule and Cancel actions (PRD §7, §13; R-02, R-09). */
export function BookingDetailBody({
  booking,
  viewerId,
  shouldOpenReschedule,
  cancelBooking,
  rescheduleBooking,
}: BookingDetailBodyProps) {
  // Only a wish: the picker opens only while the reschedule option is 'available', and
  // otherwise the same sentence as always takes its place.
  const [isPicking, setIsPicking] = useState(shouldOpenReschedule);
  const alertRef = useRef<HTMLParagraphElement>(null);
  const rescheduleButtonRef = useRef<HTMLButtonElement>(null);
  const pickerHeadingRef = useRef<HTMLHeadingElement>(null);
  const shouldReturnFocusRef = useRef(false);
  const isCancellingRef = useRef(false);

  const isRequester = booking.requester.id === viewerId;
  const other = isRequester ? booking.tutor : booking.requester;
  const otherName = displayName(other.fullName);
  const option = rescheduleOption(booking);
  const rescheduleError = rescheduleBooking.error;
  // A lost slot keeps the picker open and shows inside it. Any other refusal closes it.
  const hasClosingError = rescheduleError !== null && rescheduleError.kind !== 'slot_taken';
  const isPickerOpen =
    isPicking && option === 'available' && !rescheduleBooking.isSuccess && !hasClosingError;
  const actionError = cancelBooking.error ?? (hasClosingError ? rescheduleError : null);
  const canCancel = booking.status === 'confirmed' && !booking.hasStarted;

  useEffect(() => {
    if (isPickerOpen) {
      pickerHeadingRef.current?.focus();
    } else if (shouldReturnFocusRef.current) {
      shouldReturnFocusRef.current = false;
      rescheduleButtonRef.current?.focus();
    }
  }, [isPickerOpen]);
  // A refusal can remove the pressed button, so focus moves to the reason.
  useEffect(() => {
    if (actionError) alertRef.current?.focus();
  }, [actionError]);

  function startReschedule() {
    rescheduleBooking.reset();
    cancelBooking.reset();
    setIsPicking(true);
  }

  function keepCurrentTime() {
    shouldReturnFocusRef.current = true;
    rescheduleBooking.reset();
    setIsPicking(false);
  }

  function cancel() {
    // The ref closes the gap before the pending state renders (CS-05).
    if (isCancellingRef.current) return;
    isCancellingRef.current = true;
    rescheduleBooking.reset();
    cancelBooking.mutate(booking, {
      onSettled: () => {
        isCancellingRef.current = false;
      },
    });
  }

  const rescheduleControl = isPickerOpen ? null : (
    <RescheduleControl
      option={option}
      rescheduleCount={booking.rescheduleCount}
      buttonRef={rescheduleButtonRef}
      onStart={startReschedule}
    />
  );
  const cancelControl = canCancel ? (
    <CancelBookingControl isPending={cancelBooking.isPending} onConfirm={cancel} />
  ) : null;
  const hasActions = (option !== 'hidden' && !isPickerOpen) || canCancel;

  return (
    <>
      {actionError ? (
        <p
          ref={alertRef}
          tabIndex={-1}
          role="alert"
          className="rounded-card bg-error-container p-4 text-error-on-container focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          {actionError.message}
        </p>
      ) : null}
      <BookingCard
        booking={booking}
        viewerId={viewerId}
        actions={
          hasActions ? (
            <>
              {rescheduleControl}
              {cancelControl}
            </>
          ) : null
        }
      />
      {isPickerOpen && booking.scheduledStartUtc && booking.scheduledEndUtc ? (
        <ReschedulePanel
          booking={booking}
          viewerId={viewerId}
          startUtc={booking.scheduledStartUtc}
          endUtc={booking.scheduledEndUtc}
          mutation={rescheduleBooking}
          headingRef={pickerHeadingRef}
          onBack={keepCurrentTime}
        />
      ) : null}
      {cancelBooking.isSuccess ? (
        <ButtonLink
          href={isRequester ? '/requests/new' : '/requests'}
          className="self-start text-sm"
        >
          {isRequester ? 'Post a new request' : 'Browse open requests'}
        </ButtonLink>
      ) : null}
      {/* PRD §12. Outside the card and last, so it never competes with the session's own actions. */}
      <section aria-labelledby="safety-heading" className="flex flex-col items-center gap-3">
        <h2
          id="safety-heading"
          className="text-center text-sm font-normal wrap-anywhere text-on-surface-variant"
        >
          Is something wrong with {otherName}?
        </h2>
        <PersonSafetyActions
          viewerId={viewerId}
          person={{ id: other.id, name: otherName }}
          bookingId={booking.id}
        />
      </section>
    </>
  );
}
