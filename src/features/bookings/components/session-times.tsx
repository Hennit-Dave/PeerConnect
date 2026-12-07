'use client';

import { ErrorState } from '@/components/ui/error-state';
import { getBrowserTimeZone } from '@/lib/time/format';

import { useBookingZones } from '../hooks/use-booking-zones';
import type { ParticipantBooking } from '../queries';
import { sessionLine } from '../session-line';

type SessionTimesProps = {
  booking: ParticipantBooking;
  viewerId: string;
  startUtc: string;
  endUtc: string;
};

/** The session once per participant, each labeled by name and read in their zone (PRD §7). */
export function SessionTimes({ booking, viewerId, startUtc, endUtc }: SessionTimesProps) {
  const zonesQuery = useBookingZones(viewerId, booking.id);

  if (zonesQuery.isPending) {
    return (
      <p className="text-sm text-on-surface-variant" aria-busy="true">
        Loading the session time…
      </p>
    );
  }
  if (zonesQuery.isError) {
    return (
      <ErrorState
        message={zonesQuery.error.message}
        onRetry={() => {
          void zonesQuery.refetch();
        }}
      />
    );
  }

  const isRequester = booking.requester.id === viewerId;
  const viewer = isRequester ? booking.requester : booking.tutor;
  const other = isRequester ? booking.tutor : booking.requester;
  const people = [
    // The viewer reads their own clock from the browser. The other zone is the stored one.
    { id: viewer.id, fullName: viewer.fullName, isViewer: true, timeZone: getBrowserTimeZone() },
    {
      id: other.id,
      fullName: other.fullName,
      isViewer: false,
      timeZone: zonesQuery.data[other.id] ?? null,
    },
  ];

  return (
    <ul className="flex flex-col gap-3">
      {people.map((person) => {
        const line = sessionLine(person, startUtc, endUtc);
        return (
          <li key={person.id} className="break-words text-base text-on-surface">
            <span className="font-semibold">{line.label}:</span> {line.detail}
          </li>
        );
      })}
    </ul>
  );
}
