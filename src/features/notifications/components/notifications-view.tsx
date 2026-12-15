'use client';

import { useQueryClient } from '@tanstack/react-query';

import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import { PageContainer } from '@/components/ui/page-container';
import { PendingButton } from '@/components/ui/pending-button';

import {
  NOTIFICATIONS_EMPTY_COPY,
  NOTIFICATIONS_MORE_ERROR,
  NOTIFICATIONS_REFRESH_ERROR,
} from '../constants';
import { useMarkNotificationRead } from '../hooks/use-mark-notification-read';
import { useNotifications } from '../hooks/use-notifications';
import { notificationKeys } from '../keys';
import type { NotificationItem } from '../schemas';
import { NotificationRow } from './notification-row';

type NotificationsViewProps = {
  viewerId: string;
};

function NotificationsSkeleton() {
  return (
    <div role="status" aria-label="Loading notifications" className="flex flex-col gap-3">
      {[0, 1, 2, 3].map((key) => (
        <div
          key={key}
          className="h-18 animate-pulse rounded-card bg-surface-container-high motion-reduce:animate-none"
        />
      ))}
    </div>
  );
}

export function NotificationsView({ viewerId }: NotificationsViewProps) {
  const list = useNotifications(viewerId);
  const markRead = useMarkNotificationRead(viewerId);
  const queryClient = useQueryClient();

  // Whatever stopped the list probably stopped the bell's count too, so both are read again.
  function retry() {
    void queryClient.invalidateQueries({ queryKey: notificationKeys.all(viewerId) });
  }

  function open(item: NotificationItem) {
    // Not awaited: the link navigates either way.
    if (!item.isRead) markRead.mutate(item.id);
  }

  function renderBody() {
    if (list.isPending) return <NotificationsSkeleton />;
    if (!list.data) {
      return <ErrorState message={list.error.message} onRetry={retry} />;
    }

    const items = list.data.pages.flatMap((page) => page.items);
    const hasMoreError = list.isFetchNextPageError && !list.isFetchingNextPage;
    return (
      <>
        {list.isRefetchError ? (
          <ErrorState message={NOTIFICATIONS_REFRESH_ERROR} onRetry={retry} />
        ) : null}
        {items.length === 0 ? (
          <EmptyState message={NOTIFICATIONS_EMPTY_COPY} />
        ) : (
          <ul className="divide-y divide-outline-variant rounded-card border border-outline-variant bg-surface-container-lowest shadow-card">
            {items.map((item) => (
              <li key={item.id}>
                <NotificationRow item={item} onOpen={open} />
              </li>
            ))}
          </ul>
        )}
        {hasMoreError ? (
          <ErrorState
            message={NOTIFICATIONS_MORE_ERROR}
            onRetry={() => void list.fetchNextPage()}
          />
        ) : null}
        {list.hasNextPage && !hasMoreError ? (
          <PendingButton
            variant="outline"
            isPending={list.isFetchingNextPage}
            onClick={() => void list.fetchNextPage()}
            className="self-center"
          >
            {list.isFetchingNextPage ? 'Loading more…' : 'Load more'}
          </PendingButton>
        ) : null}
      </>
    );
  }

  return (
    <PageContainer>
      <h1 className="text-2xl font-semibold text-on-surface">Notifications</h1>
      {renderBody()}
    </PageContainer>
  );
}
