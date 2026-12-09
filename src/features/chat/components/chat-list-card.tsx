import Link from 'next/link';

import { Avatar } from '@/components/ui/avatar';
import { formatChatTimestamp } from '@/lib/time/format';

import type { ChatListItem } from '../chat-list';

type ChatListCardProps = {
  item: ChatListItem;
  onOpen: () => void;
};

export function ChatListCard({ item, onOpen }: ChatListCardProps) {
  const timeLabel = item.lastMessageAt ? formatChatTimestamp(item.lastMessageAt) : '';

  return (
    <Link
      href={`/chat?booking=${item.bookingId}`}
      onClick={onOpen}
      className="flex min-h-11 items-center gap-3 rounded-card border border-outline-variant bg-surface-container-lowest p-4 shadow-card transition-colors duration-instant hover:bg-surface-container-low active:bg-surface-container focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
    >
      <Avatar name={item.partnerName} />
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <div className="flex items-baseline justify-between gap-2">
          <span
            className={`min-w-0 truncate text-base text-on-surface ${item.hasUnread ? 'font-semibold' : 'font-normal'}`}
          >
            {item.partnerName}
          </span>
          {timeLabel ? (
            <span className="shrink-0 text-xs text-on-surface-variant">{timeLabel}</span>
          ) : null}
        </div>
        <div className="flex items-center gap-2">
          <span
            className={`min-w-0 flex-1 truncate text-sm ${item.hasUnread ? 'font-semibold text-on-surface' : 'text-on-surface-variant'}`}
          >
            {item.lastLine ?? 'No messages yet'}
          </span>
          {item.isClosed ? (
            <span className="shrink-0 rounded-badge bg-surface-container-high px-2 py-0.5 text-xs font-semibold text-on-surface-variant">
              Closed
            </span>
          ) : null}
          {/* Shape plus a bold line and a spoken name, so it never rests on colour alone. */}
          {item.hasUnread ? (
            <span className="inline-flex size-2.5 shrink-0 rounded-badge bg-primary">
              <span className="sr-only">Unread messages</span>
            </span>
          ) : null}
        </div>
      </div>
    </Link>
  );
}
