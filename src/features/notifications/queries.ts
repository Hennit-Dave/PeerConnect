import { createClient } from '@/lib/supabase/browser';
import { currentUtcIso } from '@/lib/time/format';

import { NOTIFICATION_PAGE_SIZE, NOTIFICATIONS_LOAD_ERROR } from './constants';
import {
  toNotificationPage,
  type NotificationCursor,
  type NotificationPage,
} from './notification-page';

/**
 * One page, newest first. It pages by the last row seen (keyset), so a notification that arrives
 * meanwhile neither repeats a row nor hides one. RLS returns only the viewer's own rows; the
 * filter on user_id lets the index do the work.
 */
export async function listNotifications(
  viewerId: string,
  cursor: NotificationCursor | undefined,
): Promise<NotificationPage> {
  const supabase = createClient();
  let query = supabase
    .from('notifications')
    .select('id, type, payload, read_at, created_at')
    .eq('user_id', viewerId);

  if (cursor) {
    // Together: earlier, or at the same instant with a smaller id.
    query = query
      .lte('created_at', cursor.createdAt)
      .or(`created_at.lt."${cursor.createdAt}",id.lt.${cursor.id}`);
  }

  const { data, error } = await query
    .order('created_at', { ascending: false })
    .order('id', { ascending: false })
    .limit(NOTIFICATION_PAGE_SIZE + 1);

  if (error) throw new Error(NOTIFICATIONS_LOAD_ERROR);
  return toNotificationPage(data, viewerId);
}

/** A count only: no row is sent. */
export async function countUnreadNotifications(viewerId: string): Promise<number> {
  const supabase = createClient();
  const { count, error } = await supabase
    .from('notifications')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', viewerId)
    .is('read_at', null);

  if (error || count === null) throw new Error(NOTIFICATIONS_LOAD_ERROR);
  return count;
}

/** Marks one row. A row that is already read keeps its first read time. */
export async function markNotificationRead(
  viewerId: string,
  notificationId: string,
): Promise<void> {
  const supabase = createClient();
  const { error } = await supabase
    .from('notifications')
    .update({ read_at: currentUtcIso() })
    .eq('id', notificationId)
    .eq('user_id', viewerId)
    .is('read_at', null);

  if (error) throw new Error('mark_notification_read_failed');
}
