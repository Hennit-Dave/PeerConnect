import { UNREAD_BADGE_MAX } from './constants';

/** The badge's text, or null when there is nothing to show. */
export function unreadBadgeText(count: number | undefined): string | null {
  if (!count) return null;
  return count > UNREAD_BADGE_MAX ? `${UNREAD_BADGE_MAX}+` : String(count);
}

/** The bell's spoken name. While the count is unknown it claims nothing about it. */
export function bellLabel(count: number | undefined): string {
  return count ? `Notifications, ${count} unread` : 'Notifications';
}
