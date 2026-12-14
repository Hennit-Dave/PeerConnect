import { createClient } from '@/lib/supabase/browser';

import {
  BLOCK_FAILED_MESSAGE,
  BLOCK_LOAD_FAILED_MESSAGE,
  isAlreadyBlocked,
  toReportErrorMessage,
  UNBLOCK_FAILED_MESSAGE,
} from './error-messages';

export type ReportInput = {
  reportedUserId: string;
  /** Set when the report comes from a session. */
  bookingId: string | null;
  reason: string;
};

/**
 * The database takes the reporter from the session, so no reporter id is sent (SEC-02). The row
 * is not asked for either: nobody but the developer can read a report (DB-05).
 */
export async function sendReport({
  reportedUserId,
  bookingId,
  reason,
}: ReportInput): Promise<void> {
  const supabase = createClient();
  const { error } = await supabase
    .from('reports')
    .insert({ reported_user_id: reportedUserId, booking_id: bookingId, reason });

  if (error) throw new Error(toReportErrorMessage(error.code));
}

/** Whether the viewer blocked this person. RLS returns only blocks the viewer made. */
export async function getOwnBlock(viewerId: string, personId: string): Promise<boolean> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from('blocks')
    .select('id')
    .eq('blocker_id', viewerId)
    .eq('blocked_id', personId)
    .maybeSingle();

  if (error) throw new Error(BLOCK_LOAD_FAILED_MESSAGE);
  return data !== null;
}

/** RLS refuses a blocker other than the signed-in user (SEC-02). */
export async function blockPerson(viewerId: string, personId: string): Promise<void> {
  const supabase = createClient();
  const { error } = await supabase
    .from('blocks')
    .insert({ blocker_id: viewerId, blocked_id: personId });

  if (error && !isAlreadyBlocked(error.code)) throw new Error(BLOCK_FAILED_MESSAGE);
}

/** R-12. Removing a block that is already gone is harmless. */
export async function unblockPerson(viewerId: string, personId: string): Promise<void> {
  const supabase = createClient();
  const { error } = await supabase
    .from('blocks')
    .delete()
    .eq('blocker_id', viewerId)
    .eq('blocked_id', personId);

  if (error) throw new Error(UNBLOCK_FAILED_MESSAGE);
}
