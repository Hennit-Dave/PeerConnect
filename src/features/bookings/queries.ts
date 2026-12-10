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

export type BookingParticipant = {
  id: string;
  fullName: string | null;
};

export type ParticipantBooking = {
  id: string;
  requestId: string;
  status: Enums<'booking_status'>;
  requester: BookingParticipant;
  tutor: BookingParticipant;
  scheduledStartUtc: string | null;
  scheduledEndUtc: string | null;
  /** Decided by the database clock (CS-04). `cancel_booking` has the last word. */
  hasStarted: boolean;
  rescheduleCount: number;
  /** R-09 cut-off, decided by the database clock (CS-04). `reschedule_booking` has the last word. */
  isRescheduleWindowOpen: boolean;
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

/**
 * The booking for `/bookings/[id]`. RLS shows it to its two participants only, so a missing,
 * foreign or malformed id all come back as null (N-11, SEC-03).
 */
export async function getBooking(
  bookingId: string,
  viewerId: string,
): Promise<ParticipantBooking | null> {
  if (!isUuid(bookingId)) return null;

  const supabase = createClient();
  const [booking, notStarted] = await Promise.all([
    supabase
      .from('bookings')
      .select(
        'id, request_id, status, tutor_id, requester_id, scheduled_start_utc, scheduled_end_utc, reschedule_count, tutor:profiles!bookings_tutor_id_fkey(full_name), requester:profiles!bookings_requester_id_fkey(full_name)',
      )
      .eq('id', bookingId)
      .maybeSingle(),
    // Postgres reads 'now', so the browser clock never decides whether it has started (CS-04).
    supabase
      .from('bookings')
      .select('id')
      .eq('id', bookingId)
      .or('scheduled_start_utc.is.null,scheduled_start_utc.gt.now')
      .maybeSingle(),
  ]);

  if (booking.error || notStarted.error) throw new Error(BOOKING_GENERIC_MESSAGE);
  const data = booking.data;
  if (!data || (data.requester_id !== viewerId && data.tutor_id !== viewerId)) return null;

  const isRescheduleWindowOpen = await readRescheduleWindow(
    bookingId,
    data.status === 'confirmed' && data.scheduled_start_utc !== null,
  );

  return {
    id: data.id,
    requestId: data.request_id,
    status: data.status,
    requester: { id: data.requester_id, fullName: data.requester?.full_name ?? null },
    tutor: { id: data.tutor_id, fullName: data.tutor?.full_name ?? null },
    scheduledStartUtc: data.scheduled_start_utc,
    scheduledEndUtc: data.scheduled_end_utc,
    hasStarted: !notStarted.data,
    rescheduleCount: data.reschedule_count,
    isRescheduleWindowOpen,
  };
}

/** Asked only once the viewer is known to be a participant of a scheduled booking. */
async function readRescheduleWindow(bookingId: string, isScheduled: boolean): Promise<boolean> {
  if (!isScheduled) return false;

  const supabase = createClient();
  const { data, error } = await supabase.rpc('is_reschedule_window_open', {
    p_booking_id: bookingId,
  });

  if (error) throw new Error(BOOKING_GENERIC_MESSAGE);
  return data;
}

/** Each participant's stored zone by user id, or null. Only participants may ask (DB-10). */
export async function getBookingZones(bookingId: string): Promise<Record<string, string | null>> {
  const supabase = createClient();
  const { data, error } = await supabase.rpc('get_booking_zones', { p_booking_id: bookingId });

  if (error) throw new Error(BOOKING_GENERIC_MESSAGE);

  return Object.fromEntries(data.map((row) => [row.user_id, row.timezone]));
}
