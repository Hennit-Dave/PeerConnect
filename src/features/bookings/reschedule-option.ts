import { MAX_RESCHEDULES } from './constants';
import type { ParticipantBooking } from './queries';

/** Which reschedule control `/bookings/[id]` shows. Display only: the database decides (B-02). */
export type RescheduleOption = 'hidden' | 'limit_reached' | 'closed' | 'available';

type RescheduleFacts = Pick<
  ParticipantBooking,
  'status' | 'scheduledStartUtc' | 'hasStarted' | 'rescheduleCount' | 'isRescheduleWindowOpen'
>;

export function rescheduleOption(booking: RescheduleFacts): RescheduleOption {
  // R-09: a booking waiting for a time uses "Pick a time". A closed or started one shows nothing.
  if (booking.status !== 'confirmed' || booking.scheduledStartUtc === null) return 'hidden';
  if (booking.hasStarted) return 'hidden';
  if (booking.rescheduleCount >= MAX_RESCHEDULES) return 'limit_reached';
  // The server clock decided this flag (CS-04).
  return booking.isRescheduleWindowOpen ? 'available' : 'closed';
}

/** "1 reschedule left", in plain words. */
export function reschedulesLeftLabel(rescheduleCount: number): string {
  const left = Math.max(0, MAX_RESCHEDULES - rescheduleCount);
  if (left === 0) return 'No reschedules left';
  return `${left} ${left === 1 ? 'reschedule' : 'reschedules'} left`;
}

export function rescheduledNotice(rescheduleCount: number): string {
  return `Session time changed. ${reschedulesLeftLabel(rescheduleCount)}.`;
}
