'use client';

import { CollapsibleSection } from '@/components/ui/collapsible-section';
import { countLabel } from '@/components/ui/count-label';
import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import { PageContainer } from '@/components/ui/page-container';
import type { SectionKey } from '@/stores/section-open-store';

import { splitChatList, type ChatListItem } from '../chat-list';
import {
  CHAT_ACTIVE_EMPTY_COPY,
  CHAT_CLOSED_EMPTY_COPY,
  CHAT_LIST_CAP_COPY,
  CHAT_LIST_EMPTY_COPY,
} from '../constants';
import { useChatList } from '../hooks/use-chat-list';
import { ChatListCard } from './chat-list-card';

type ChatListProps = {
  viewerId: string;
  onOpenChat: () => void;
};

const CHAT_NOUN = { one: 'chat', other: 'chats' };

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

type ChatGroupProps = {
  sectionKey: SectionKey;
  title: string;
  defaultOpen: boolean;
  /** Undefined while the list loads. */
  items: ChatListItem[] | undefined;
  /** The whole list hit its cap, so this group may hold more than it shows. */
  isCapped: boolean;
  emptyCopy: string;
  onOpenChat: () => void;
};

function ChatGroup({
  sectionKey,
  title,
  defaultOpen,
  items,
  isCapped,
  emptyCopy,
  onOpenChat,
}: ChatGroupProps) {
  function renderItems() {
    if (!items) return <ChatListSkeleton />;
    if (items.length === 0) return <EmptyState message={emptyCopy} />;

    return (
      <ul className="flex flex-col gap-3">
        {items.map((item) => (
          <li key={item.bookingId}>
            <ChatListCard item={item} onOpen={onOpenChat} />
          </li>
        ))}
      </ul>
    );
  }

  return (
    <CollapsibleSection
      sectionKey={sectionKey}
      title={title}
      defaultOpen={defaultOpen}
      count={items ? countLabel(items.length, isCapped, CHAT_NOUN) : undefined}
    >
      {renderItems()}
    </CollapsibleSection>
  );
}

export function ChatList({ viewerId, onOpenChat }: ChatListProps) {
  const list = useChatList(viewerId);

  function renderBody() {
    if (list.isError) {
      return <ErrorState message={list.error.message} onRetry={() => void list.refetch()} />;
    }
    if (list.data && list.data.items.length === 0) {
      return <EmptyState message={CHAT_LIST_EMPTY_COPY} />;
    }

    // Two collapsible groups (PRD §8). Closed chats stay readable; only the database decides
    // whether a chat takes messages (N-12).
    const groups = list.data ? splitChatList(list.data.items) : undefined;
    const isCapped = list.data?.isCapped ?? false;
    return (
      <>
        <ChatGroup
          sectionKey="chats-active"
          title="Active"
          defaultOpen
          items={groups?.active}
          isCapped={isCapped}
          emptyCopy={CHAT_ACTIVE_EMPTY_COPY}
          onOpenChat={onOpenChat}
        />
        <ChatGroup
          sectionKey="chats-closed"
          title="Closed"
          defaultOpen={false}
          items={groups?.closed}
          isCapped={isCapped}
          emptyCopy={CHAT_CLOSED_EMPTY_COPY}
          onOpenChat={onOpenChat}
        />
        {/* The cap is on the whole list, so its sentence sits under both groups. */}
        {isCapped ? <p className="text-sm text-on-surface-variant">{CHAT_LIST_CAP_COPY}</p> : null}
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
