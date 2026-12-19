import { mapSubjectTags } from '@/features/requests/mappers';
import { createClient } from '@/lib/supabase/browser';

import { SESSIONS_PAST_LIMIT, SESSIONS_UPCOMING_LIMIT } from './constants';
import { BOOKING_GENERIC_MESSAGE } from './error-messages';
import {
  buildSessionSections,
  sessionPeople,
  type SessionListItem,
  type SessionSections,
} from './sessions-list';

const SESSION_COLUMNS =
  'id, request_id, status, requester_id, tutor_id, scheduled_start_utc, scheduled_end_utc, reschedule_count, tutor:profiles!bookings_tutor_id_fkey(full_name), requester:profiles!bookings_requester_id_fkey(full_name), request:requests!bookings_request_id_fkey(description, request_subjects(subjects(id, name, normalized_name)))';

/**
 * Both sections of `/bookings` (R-11). RLS returns only the viewer's own bookings (N-11).
 * Postgres reads 'now' in every filter, so the browser clock never sorts a session (CS-04).
 */
export async function listSessions(viewerId: string): Promise<SessionSections<SessionListItem>> {
  const supabase = createClient();
  const [upcoming, past] = await Promise.all([
    // Confirmed, and either waiting for a time or not yet over. Waiting ones first.
    supabase
      .from('bookings')
      .select(SESSION_COLUMNS)
      .eq('status', 'confirmed')
      .or('scheduled_end_utc.is.null,scheduled_end_utc.gt.now')
      .order('scheduled_start_utc', { ascending: true, nullsFirst: true })
      .order('id', { ascending: true })
      .limit(SESSIONS_UPCOMING_LIMIT + 1),
    // Everything else, the latest session first.
    supabase
      .from('bookings')
      .select(SESSION_COLUMNS)
      .or('status.neq.confirmed,scheduled_end_utc.lte.now')
      .order('scheduled_start_utc', { ascending: false, nullsFirst: false })
      .order('created_at', { ascending: false })
      .order('id', { ascending: true })
      .limit(SESSIONS_PAST_LIMIT + 1),
  ]);
  if (upcoming.error || past.error) throw new Error(BOOKING_GENERIC_MESSAGE);

  const sections = buildSessionSections(upcoming.data, past.data);
  const scheduledIds = sections.upcoming
    .filter((row) => row.scheduled_start_utc !== null)
    .map((row) => row.id);
  const facts = await readUpcomingFacts(scheduledIds);

  type Row = (typeof sections.upcoming)[number];
  function toItem(row: Row, isPast: boolean): SessionListItem {
    const people = sessionPeople(
      { id: row.requester_id, fullName: row.requester?.full_name ?? null },
      { id: row.tutor_id, fullName: row.tutor?.full_name ?? null },
      viewerId,
    );
    return {
      id: row.id,
      requestId: row.request_id,
      status: row.status,
      ...people,
      description: row.request?.description ?? null,
      subjects: mapSubjectTags(row.request?.request_subjects),
      scheduledStartUtc: row.scheduled_start_utc,
      scheduledEndUtc: row.scheduled_end_utc,
      rescheduleCount: row.reschedule_count,
      hasStarted: isPast || facts.startedIds.has(row.id),
      isRescheduleWindowOpen: !isPast && facts.openWindowIds.has(row.id),
    };
  }

  return {
    ...sections,
    upcoming: sections.upcoming.map((row) => toItem(row, false)),
    past: sections.past.map((row) => toItem(row, true)),
  };
}

/**
 * For each scheduled upcoming session: has it started, and is the R-09 window still open?
 * Both come from the database clock, asked in parallel as `getBooking` does (CS-04).
 */
async function readUpcomingFacts(
  bookingIds: string[],
): Promise<{ startedIds: Set<string>; openWindowIds: Set<string> }> {
  if (bookingIds.length === 0) return { startedIds: new Set(), openWindowIds: new Set() };

  const supabase = createClient();
  const [notStarted, ...windows] = await Promise.all([
    supabase.from('bookings').select('id').in('id', bookingIds).gt('scheduled_start_utc', 'now'),
    ...bookingIds.map((id) => supabase.rpc('is_reschedule_window_open', { p_booking_id: id })),
  ]);
  if (notStarted.error || windows.some((result) => result.error)) {
    throw new Error(BOOKING_GENERIC_MESSAGE);
  }

  const notStartedIds = new Set(notStarted.data.map((row) => row.id));
  return {
    startedIds: new Set(bookingIds.filter((id) => !notStartedIds.has(id))),
    openWindowIds: new Set(bookingIds.filter((_id, index) => windows[index]?.data === true)),
  };
}
