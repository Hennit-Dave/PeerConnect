'use client';

import ClipboardList from 'lucide-react/icons/clipboard-list';

import { ButtonLink } from '@/components/ui/button-link';
import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import { PageContainer } from '@/components/ui/page-container';

import {
  SESSIONS_EMPTY_COPY,
  SESSIONS_PAST_CAP_COPY,
  SESSIONS_PAST_EMPTY_COPY,
  SESSIONS_UPCOMING_CAP_COPY,
  SESSIONS_UPCOMING_EMPTY_COPY,
} from '../constants';
import { useSessions } from '../hooks/use-sessions';
import { SessionsSection } from './sessions-section';

type SessionsViewProps = {
  viewerId: string;
};

export function SessionsView({ viewerId }: SessionsViewProps) {
  const sessions = useSessions(viewerId);

  function renderBody() {
    if (sessions.isError) {
      return (
        <ErrorState message={sessions.error.message} onRetry={() => void sessions.refetch()} />
      );
    }

    const data = sessions.data;
    if (data && data.upcoming.length === 0 && data.past.length === 0) {
      return (
        <EmptyState
          message={SESSIONS_EMPTY_COPY}
          action={
            <ButtonLink href="/requests" variant="outline" className="text-sm">
              <ClipboardList aria-hidden="true" className="size-5 shrink-0" />
              Go to requests
            </ButtonLink>
          }
        />
      );
    }

    // One scroll, two collapsible sections (R-11). Each shows its own skeleton while loading.
    return (
      <>
        <SessionsSection
          section="upcoming"
          title="Upcoming"
          defaultOpen
          items={data?.upcoming}
          isCapped={data?.isUpcomingCapped ?? false}
          emptyCopy={SESSIONS_UPCOMING_EMPTY_COPY}
          capCopy={SESSIONS_UPCOMING_CAP_COPY}
        />
        <SessionsSection
          section="past"
          title="Past"
          defaultOpen={false}
          items={data?.past}
          isCapped={data?.isPastCapped ?? false}
          emptyCopy={SESSIONS_PAST_EMPTY_COPY}
          capCopy={SESSIONS_PAST_CAP_COPY}
        />
      </>
    );
  }

  return (
    <PageContainer>
      <h1 className="text-2xl font-semibold text-on-surface">Sessions</h1>
      {renderBody()}
    </PageContainer>
  );
}
