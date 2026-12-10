import { createClient } from '@/lib/supabase/browser';

import { CALL_ERROR_MESSAGE } from './constants';
import { type CallAccess, parseCallAccess } from './schemas';

/** Thrown when the database refuses the caller, so the screen shows one "not available" panel. */
export class CallUnavailableError extends Error {}

/** One row from `get_call_access`. The caller comes from the session, never from the client. */
export async function getCallAccess(bookingId: string): Promise<CallAccess> {
  const supabase = createClient();
  const { data, error } = await supabase.rpc('get_call_access', { p_booking_id: bookingId });

  // Same refusal for a missing booking and someone else's (N-11, SEC-03).
  if (error?.message === 'not_allowed') throw new CallUnavailableError(CALL_ERROR_MESSAGE);
  if (error) throw new Error(CALL_ERROR_MESSAGE);

  const access = parseCallAccess(data);
  if (!access) throw new Error(CALL_ERROR_MESSAGE);
  return access;
}

/** R-06. A refusal is not shown: the session page tells the viewer where things stand. */
export async function completeBooking(bookingId: string): Promise<void> {
  const supabase = createClient();
  const { error } = await supabase.rpc('complete_booking', { booking_id: bookingId });
  if (error) throw new Error(CALL_ERROR_MESSAGE);
}
