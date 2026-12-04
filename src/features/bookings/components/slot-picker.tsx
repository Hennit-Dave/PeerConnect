'use client';

import { useEffect, useRef, useState } from 'react';

import { useRequestDetail } from '@/features/requests/hooks/use-request-detail';

import type { useBookSlot } from '../hooks/use-book-slot';
import { useBookableSlots } from '../hooks/use-bookable-slots';
import { OpenSlots } from './open-slots';

type SlotPickerProps = {
  viewerId: string;
  requestId: string;
  bookingId: string;
  tutorId: string;
  bookSlot: ReturnType<typeof useBookSlot>;
};

export function SlotPicker({ viewerId, requestId, bookingId, tutorId, bookSlot }: SlotPickerProps) {
  const slotsQuery = useBookableSlots(viewerId, tutorId);
  // Only decorates matching times, so the picker works without it.
  const requestQuery = useRequestDetail(viewerId, requestId);
  const [dayKey, setDayKey] = useState<string | null>(null);
  const [slotId, setSlotId] = useState<string | null>(null);
  const isSubmittingRef = useRef(false);
  const alertRef = useRef<HTMLParagraphElement>(null);

  // A refused booking removes the pressed button, so focus moves to the reason.
  useEffect(() => {
    if (bookSlot.error) alertRef.current?.focus();
  }, [bookSlot.error]);

  function choose(nextDayKey: string | null, nextSlotId: string | null) {
    if (bookSlot.isPending) return;
    bookSlot.reset();
    setDayKey(nextDayKey);
    setSlotId(nextSlotId);
  }

  function book(chosenSlotId: string) {
    // The ref closes the gap before the pending state renders (CS-05).
    if (isSubmittingRef.current) return;
    isSubmittingRef.current = true;
    bookSlot.mutate(
      { bookingId, slotId: chosenSlotId, tutorId },
      {
        onError: (error) => {
          if (error.kind === 'slot_taken') setSlotId(null);
        },
        onSettled: () => {
          isSubmittingRef.current = false;
        },
      },
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {bookSlot.error ? (
        <p
          ref={alertRef}
          tabIndex={-1}
          role="alert"
          className="rounded-card bg-error-container p-4 text-error-on-container focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          {bookSlot.error.message}
        </p>
      ) : null}
      <OpenSlots
        slots={slotsQuery.data}
        isPending={slotsQuery.isPending}
        errorMessage={slotsQuery.isError ? slotsQuery.error.message : null}
        onRetry={() => {
          void slotsQuery.refetch();
        }}
        preferredTimes={requestQuery.data?.preferredTimes ?? []}
        dayKey={dayKey}
        slotId={slotId}
        isBooking={bookSlot.isPending}
        onChooseDay={(key) => choose(key, null)}
        onChooseSlot={(id) => choose(dayKey, id)}
        onBook={book}
      />
    </div>
  );
}
