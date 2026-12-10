'use client';

import { useEffect, useRef, useState } from 'react';
import type { UseMutationResult } from '@tanstack/react-query';

import type { UtcTimeRange } from '@/lib/time/format';

import type { SlotChoiceError } from '../error-messages';
import { useBookableSlots } from '../hooks/use-bookable-slots';
import { OpenSlots } from './open-slots';
import type { SlotChoiceCopy } from './time-list';

/** Booking a first time and rescheduling both send one chosen slot to the database. */
type SlotMutation<TVariables> = Pick<
  UseMutationResult<void, SlotChoiceError, TVariables>,
  'isPending' | 'error' | 'reset' | 'mutate'
>;

type SlotPickerProps<TVariables> = {
  viewerId: string;
  tutorId: string;
  preferredTimes: readonly UtcTimeRange[];
  mutation: SlotMutation<TVariables>;
  toVariables: (slotId: string) => TVariables;
  copy: SlotChoiceCopy;
  emptyMessage: string;
};

export function SlotPicker<TVariables>({
  viewerId,
  tutorId,
  preferredTimes,
  mutation,
  toVariables,
  copy,
  emptyMessage,
}: SlotPickerProps<TVariables>) {
  const slotsQuery = useBookableSlots(viewerId, tutorId);
  const [dayKey, setDayKey] = useState<string | null>(null);
  const [slotId, setSlotId] = useState<string | null>(null);
  const isSubmittingRef = useRef(false);
  const alertRef = useRef<HTMLParagraphElement>(null);

  // A refusal removes the pressed button, so focus moves to the reason.
  useEffect(() => {
    if (mutation.error) alertRef.current?.focus();
  }, [mutation.error]);

  function choose(nextDayKey: string | null, nextSlotId: string | null) {
    if (mutation.isPending) return;
    mutation.reset();
    setDayKey(nextDayKey);
    setSlotId(nextSlotId);
  }

  function submit(chosenSlotId: string) {
    // The ref closes the gap before the pending state renders (CS-05).
    if (isSubmittingRef.current) return;
    isSubmittingRef.current = true;
    mutation.mutate(toVariables(chosenSlotId), {
      onError: (error) => {
        if (error.kind === 'slot_taken') setSlotId(null);
      },
      onSettled: () => {
        isSubmittingRef.current = false;
      },
    });
  }

  return (
    <div className="flex flex-col gap-4">
      {mutation.error ? (
        <p
          ref={alertRef}
          tabIndex={-1}
          role="alert"
          className="rounded-card bg-error-container p-4 text-error-on-container focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          {mutation.error.message}
        </p>
      ) : null}
      <OpenSlots
        slots={slotsQuery.data}
        isPending={slotsQuery.isPending}
        errorMessage={slotsQuery.isError ? slotsQuery.error.message : null}
        onRetry={() => {
          void slotsQuery.refetch();
        }}
        preferredTimes={preferredTimes}
        dayKey={dayKey}
        slotId={slotId}
        isBooking={mutation.isPending}
        copy={copy}
        emptyMessage={emptyMessage}
        onChooseDay={(key) => choose(key, null)}
        onChooseSlot={(id) => choose(dayKey, id)}
        onBook={submit}
      />
    </div>
  );
}
