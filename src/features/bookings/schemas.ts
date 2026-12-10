import { isUuid } from '@/lib/text/is-uuid';

export type RescheduleInput = { bookingId: string; newSlotId: string };

/** Both ids must be plain uuids before they reach `reschedule_booking` (C-10, SEC-12). */
export function parseRescheduleInput(raw: RescheduleInput): RescheduleInput | null {
  if (!isUuid(raw.bookingId) || !isUuid(raw.newSlotId)) return null;
  return { bookingId: raw.bookingId.toLowerCase(), newSlotId: raw.newSlotId.toLowerCase() };
}
