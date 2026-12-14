import Link from 'next/link';
import type { ComponentType, SVGProps } from 'react';
import Bell from 'lucide-react/icons/bell';
import CalendarCheck from 'lucide-react/icons/calendar-check';
import CalendarClock from 'lucide-react/icons/calendar-clock';
import CalendarX from 'lucide-react/icons/calendar-x';
import ClipboardList from 'lucide-react/icons/clipboard-list';
import HandHelping from 'lucide-react/icons/hand-helping';
import MessageCircle from 'lucide-react/icons/message-circle';
import Star from 'lucide-react/icons/star';

import { formatTimeAgo } from '@/lib/time/format';

import { NOTIFICATION_COPY, NOTIFICATION_FALLBACK_COPY } from '../constants';
import type { NotificationItem, NotificationType } from '../schemas';

type NotificationRowProps = {
  item: NotificationItem;
  onOpen: (item: NotificationItem) => void;
};

const ICONS: Record<NotificationType, ComponentType<SVGProps<SVGSVGElement>>> = {
  matching_request: ClipboardList,
  request_claimed: HandHelping,
  booking_scheduled: CalendarCheck,
  booking_rescheduled: CalendarClock,
  booking_cancelled: CalendarX,
  new_message: MessageCircle,
  rating_received: Star,
};

const ROW_CLASS = 'flex min-h-11 items-start gap-3 p-4';

const LINK_CLASS =
  'rounded-card transition-colors duration-instant hover:bg-surface-container-low active:bg-surface-container focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary';

/** One notification: what happened, when, and whether it is unread, in words and in weight. */
export function NotificationRow({ item, onOpen }: NotificationRowProps) {
  const Icon = item.type ? ICONS[item.type] : Bell;
  const copy = item.type ? NOTIFICATION_COPY[item.type] : NOTIFICATION_FALLBACK_COPY;

  const content = (
    <>
      <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-avatar bg-surface-container-high text-on-surface">
        <Icon aria-hidden="true" className="size-5" />
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span
          className={`text-base text-on-surface ${item.isRead ? 'font-normal' : 'font-semibold'}`}
        >
          {copy}
        </span>
        <time dateTime={item.createdAt} className="text-sm text-on-surface-variant">
          {formatTimeAgo(item.createdAt)}
        </time>
      </span>
      {item.isRead ? null : (
        <span className="shrink-0 rounded-badge bg-primary-container px-2.5 py-1 text-xs font-semibold text-primary-on-container">
          Unread
        </span>
      )}
    </>
  );

  if (!item.href) return <div className={ROW_CLASS}>{content}</div>;

  return (
    <Link href={item.href} onClick={() => onOpen(item)} className={`${ROW_CLASS} ${LINK_CLASS}`}>
      {content}
    </Link>
  );
}
