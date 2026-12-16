import { NOTIFICATION_PAGE_SIZE } from './constants';
import { parseNotificationRow, type NotificationItem, type NotificationRow } from './schemas';

/** The last row already shown. The next page starts right after it, whatever has arrived since. */
export type NotificationCursor = { createdAt: string; id: string };

export type NotificationPage = {
  items: NotificationItem[];
  nextCursor: NotificationCursor | undefined;
};

/** Takes up to one row more than a page. The extra row is only the sign that there is more. */
export function toNotificationPage(
  rows: readonly NotificationRow[],
  viewerId: string,
): NotificationPage {
  const items = rows
    .slice(0, NOTIFICATION_PAGE_SIZE)
    .map((row) => parseNotificationRow(row, viewerId));
  const last = items.at(-1);
  const hasMore = rows.length > NOTIFICATION_PAGE_SIZE;
  return {
    items,
    nextCursor: hasMore && last ? { createdAt: last.createdAt, id: last.id } : undefined,
  };
}
