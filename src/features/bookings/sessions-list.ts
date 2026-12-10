import { displayName } from '@/features/profile/display-name';
import type { RequestSubjectTag } from '@/features/requests/queries';
import { formatLocalSession } from '@/lib/time/format';
import { formatTimeZoneName } from '@/lib/time/zone-name';
import type { Enums } from '@/types/database.types';

import {
  SESSION_NO_TIME_COPY,
  SESSION_STUDENT_PICKS_COPY,
  SESSION_TOO_CLOSE_COPY,
  SESSION_WAITING_FOR_TIME_COPY,
  SESSIONS_PAST_LIMIT,
  SESSIONS_UPCOMING_LIMIT,
} from './constants';
import { rescheduleOption, reschedulesLeftLabel } from './reschedule-option';

export type SessionSection = 'upcoming' | 'past';

/** One booking on `/bookings`, as the viewer sees it (R-11). */
export type SessionListItem = {
  id: string;
  requestId: string;
  status: Enums<'booking_status'>;
  /** True when the viewer is the tutor, false when they asked for help. */
  isTutor: boolean;
  otherName: string;
  /** Null when the request text could not be read. */
  description: string | null;
  subjects: RequestSubjectTag[];
  scheduledStartUtc: string | null;
  scheduledEndUtc: string | null;
  rescheduleCount: number;
  /** Decided by the database clock (CS-04). Always true on a past session. */
  hasStarted: boolean;
  /** R-09 cut-off, decided by the database clock (CS-04). */
  isRescheduleWindowOpen: boolean;
};

export type SessionSections<T> = {
  upcoming: T[];
  past: T[];
  isUpcomingCapped: boolean;
  isPastCapped: boolean;
};

/**
 * Each section is read with one more row than it shows, so a full section says it is capped.
 * The two reads run a moment apart; a session that ends in between can come back in both, and
 * Past wins, because the later read is the newer state.
 */
export function buildSessionSections<T extends { id: string }>(
  upcomingRows: readonly T[],
  pastRows: readonly T[],
  limits = { upcoming: SESSIONS_UPCOMING_LIMIT, past: SESSIONS_PAST_LIMIT },
): SessionSections<T> {
  const past = pastRows.slice(0, limits.past);
  const pastIds = new Set(past.map((row) => row.id));
  const upcoming = upcomingRows.filter((row) => !pastIds.has(row.id)).slice(0, limits.upcoming);

  return {
    upcoming,
    past,
    isUpcomingCapped: upcomingRows.length > limits.upcoming,
    isPastCapped: pastRows.length > limits.past,
  };
}

type Participant = { id: string; fullName: string | null };

/** Which side of the booking the viewer is on, and the other person's name. */
export function sessionPeople(
  requester: Participant,
  tutor: Participant,
  viewerId: string,
): { isTutor: boolean; otherName: string } {
  const isTutor = tutor.id === viewerId;
  return { isTutor, otherName: displayName(isTutor ? requester.fullName : tutor.fullName) };
}

export function sessionRoleLabel(isTutor: boolean): string {
  return isTutor ? 'You are tutoring' : 'You are getting help';
}

/** The session in the viewer's own clock, with the zone in plain words (B-07, N-20). */
export function sessionCardTime(
  item: Pick<SessionListItem, 'status' | 'scheduledStartUtc' | 'scheduledEndUtc'>,
  timeZone: string,
  locale?: string,
): { when: string; zoneName: string | null } {
  const { scheduledStartUtc, scheduledEndUtc } = item;
  if (!scheduledStartUtc || !scheduledEndUtc) {
    const when = item.status === 'confirmed' ? SESSION_WAITING_FOR_TIME_COPY : SESSION_NO_TIME_COPY;
    return { when, zoneName: null };
  }
  return {
    when: formatLocalSession(scheduledStartUtc, scheduledEndUtc, timeZone, locale),
    zoneName: formatTimeZoneName(timeZone, locale, scheduledStartUtc),
  };
}

/** What sits under an upcoming card. Display only: the database decides (B-02, R-09, N-16). */
export type SessionCardAction =
  | { kind: 'reschedule'; href: string; leftLabel: string }
  | { kind: 'pick_time'; href: string }
  | { kind: 'note'; text: string };

export function sessionCardAction(
  item: SessionListItem,
  section: SessionSection,
): SessionCardAction | null {
  if (section === 'past' || item.status !== 'confirmed') return null;

  // R-01: only the requester picks the first time.
  if (item.scheduledStartUtc === null) {
    return item.isTutor
      ? { kind: 'note', text: SESSION_STUDENT_PICKS_COPY }
      : { kind: 'pick_time', href: `/requests/${item.requestId}/book` };
  }

  switch (rescheduleOption(item)) {
    case 'available':
      return {
        kind: 'reschedule',
        href: `/bookings/${item.id}?reschedule=1`,
        leftLabel: reschedulesLeftLabel(item.rescheduleCount),
      };
    case 'limit_reached':
      return { kind: 'note', text: reschedulesLeftLabel(item.rescheduleCount) };
    case 'closed':
      return { kind: 'note', text: SESSION_TOO_CLOSE_COPY };
    case 'hidden':
      return null;
  }
}
