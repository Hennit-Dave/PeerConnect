'use client';

import type { Ref } from 'react';
import ArrowLeft from 'lucide-react/icons/arrow-left';

import { PendingButton } from '@/components/ui/pending-button';
import { formatLocalSession, getBrowserTimeZone } from '@/lib/time/format';

import { MAX_RESCHEDULES, NO_RESCHEDULE_SLOTS_MESSAGE } from '../constants';
import type { useRescheduleBooking } from '../hooks/use-reschedule-booking';
import type { ParticipantBooking } from '../queries';
import { SlotPicker } from './slot-picker';

type ReschedulePanelProps = {
  booking: ParticipantBooking;
  viewerId: string;
  startUtc: string;
  endUtc: string;
  mutation: ReturnType<typeof useRescheduleBooking>;
  headingRef: Ref<HTMLHeadingElement>;
  onBack: () => void;
};

/** The slot picker, inline on `/bookings/[id]`, aimed at a new time for this session. */
export function ReschedulePanel({
  booking,
  viewerId,
  startUtc,
  endUtc,
  mutation,
  headingRef,
  onBack,
}: ReschedulePanelProps) {
  const currentSession = formatLocalSession(startUtc, endUtc, getBrowserTimeZone());
  const copy = {
    confirm: (chosenSession: string) =>
      `Move this session from ${currentSession} to ${chosenSession}?`,
    action: 'Yes, move it',
    pendingAction: 'Moving…',
  };

  return (
    <section
      aria-labelledby="reschedule-heading"
      className="flex flex-col gap-4 rounded-card border border-outline-variant bg-surface-container-lowest p-5 shadow-card sm:p-6"
    >
      <div className="flex flex-col gap-1">
        <h2
          id="reschedule-heading"
          ref={headingRef}
          tabIndex={-1}
          className="text-base font-semibold text-on-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          Pick a new time
        </h2>
        <p className="break-words text-sm text-on-surface-variant">
          Current time: {currentSession}. Moving it uses 1 of the {MAX_RESCHEDULES} reschedules a
          session allows.
        </p>
      </div>
      <PendingButton
        variant="outline"
        isPending={mutation.isPending}
        onClick={onBack}
        className="self-start text-sm"
      >
        <ArrowLeft aria-hidden="true" className="size-5 shrink-0" />
        Keep current time
      </PendingButton>
      <SlotPicker
        viewerId={viewerId}
        tutorId={booking.tutor.id}
        preferredTimes={[]}
        mutation={mutation}
        toVariables={(slotId) => ({
          slotId,
          tutorId: booking.tutor.id,
          requestId: booking.requestId,
        })}
        copy={copy}
        emptyMessage={NO_RESCHEDULE_SLOTS_MESSAGE}
      />
    </section>
  );
}
