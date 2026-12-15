'use client';

import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import { PageContainer } from '@/components/ui/page-container';

import { CHAT_LIST_CAP_COPY, CHAT_LIST_EMPTY_COPY } from '../constants';
import { useChatList } from '../hooks/use-chat-list';
import { ChatListCard } from './chat-list-card';

type ChatListProps = {
  viewerId: string;
  onOpenChat: () => void;
};

function ChatListSkeleton() {
  return (
    <div role="status" aria-label="Loading your chats" className="flex flex-col gap-3">
      {[0, 1, 2].map((key) => (
        <div
          key={key}
          className="h-20 animate-pulse rounded-card bg-surface-container-high motion-reduce:animate-none"
        />
      ))}
    </div>
  );
}

export function ChatList({ viewerId, onOpenChat }: ChatListProps) {
  const list = useChatList(viewerId);

  function renderBody() {
    if (list.isPending) return <ChatListSkeleton />;
    if (list.isError) {
      return <ErrorState message={list.error.message} onRetry={() => void list.refetch()} />;
    }
    if (list.data.items.length === 0) return <EmptyState message={CHAT_LIST_EMPTY_COPY} />;

    return (
      <>
        <ul className="flex flex-col gap-3">
          {list.data.items.map((item) => (
            <li key={item.bookingId}>
              <ChatListCard item={item} onOpen={onOpenChat} />
            </li>
          ))}
        </ul>
        {list.data.isCapped ? (
          <p className="text-sm text-on-surface-variant">{CHAT_LIST_CAP_COPY}</p>
        ) : null}
      </>
    );
  }

  return (
    <PageContainer>
      <h1 className="text-2xl font-semibold text-on-surface">Chats</h1>
      {renderBody()}
    </PageContainer>
  );
}
