'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import Bell from 'lucide-react/icons/bell';

import { useUnreadCount } from '../hooks/use-unread-count';
import { bellLabel, unreadBadgeText } from '../unread-label';

type NotificationBellProps = {
  viewerId: string;
};

const BELL_CLASS =
  'relative inline-flex size-11 shrink-0 items-center justify-center rounded-button transition-colors duration-instant active:bg-surface-container-highest focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary';

/** The bell in the signed-in frame (PRD §15). The number is text, so colour carries nothing. */
export function NotificationBell({ viewerId }: NotificationBellProps) {
  const isCurrent = usePathname() === '/notifications';
  const count = useUnreadCount(viewerId);
  const badge = unreadBadgeText(count);
  const stateClass = isCurrent
    ? 'bg-surface-container-high text-on-surface'
    : 'text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface';

  return (
    <Link
      href="/notifications"
      aria-label={bellLabel(count)}
      aria-current={isCurrent ? 'page' : undefined}
      className={`${BELL_CLASS} ${stateClass}`}
    >
      <Bell aria-hidden="true" className="size-6" />
      {badge ? (
        <span
          aria-hidden="true"
          className="absolute right-0 top-0 inline-flex h-5 min-w-5 items-center justify-center rounded-badge bg-primary px-1 text-xs font-semibold text-primary-on"
        >
          {badge}
        </span>
      ) : null}
    </Link>
  );
}
