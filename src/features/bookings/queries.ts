import { createClient } from '@/lib/supabase/browser';
import { isUuid } from '@/lib/text/is-uuid';
import { currentPreviewWindowUtc } from '@/lib/time/format';
import { MAX_SLOTS_IN_WINDOW, SLOT_WINDOW_DAYS } from '@/lib/time/slot-window';
import type { Enums } from '@/types/database.types';

import { BOOKING_GENERIC_MESSAGE } from './error-messages';

export type RequestBooking = {
  id: string;
  status: Enums<'booking_status'>;
  tutorId: string;
  scheduledStartUtc: string | null;
  scheduledEndUtc: string | null;
};

export type BookableSlot = {
  id: string;
  startUtc: string;
  endUtc: string;
};

/**
 * The booking on a request the viewer posted. RLS hides every other row, so a missing,
 * foreign or malformed id all come back as null (N-11, SEC-03).
 */
export async function getBookingForRequest(
  requestId: string,
  viewerId: string,
): Promise<RequestBooking | null> {
  if (!isUuid(requestId)) return null;

  const supabase = createClient();
  const { data, error } = await supabase
    .from('bookings')
    .select('id, status, tutor_id, scheduled_start_utc, scheduled_end_utc')
    .eq('request_id', requestId)
    .eq('requester_id', viewerId)
    .maybeSingle();

  if (error) throw new Error(BOOKING_GENERIC_MESSAGE);
  if (!data) return null;

  return {
    id: data.id,
    status: data.status,
    tutorId: data.tutor_id,
    scheduledStartUtc: data.scheduled_start_utc,
    scheduledEndUtc: data.scheduled_end_utc,
  };
}

/** The tutor's open slots in the materialized window (PRD §7). `book_slot` has the last word. */
export async function listBookableSlots(tutorId: string): Promise<BookableSlot[]> {
  const supabase = createClient();
  const { endIso } = currentPreviewWindowUtc(SLOT_WINDOW_DAYS);
  const { data, error } = await supabase
    .from('availability_slots')
    .select('id, start_utc, end_utc')
    .eq('tutor_id', tutorId)
    .eq('is_booked', false)
    // Postgres reads 'now', so a slow browser clock cannot list a slot that has started (CS-04).
    .gt('start_utc', 'now')
    .lt('start_utc', endIso)
    .order('start_utc', { ascending: true })
    .limit(MAX_SLOTS_IN_WINDOW);

  if (error) throw new Error(BOOKING_GENERIC_MESSAGE);

  return data.map((row) => ({ id: row.id, startUtc: row.start_utc, endUtc: row.end_utc }));
}
