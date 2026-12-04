'use client';

import Link from 'next/link';

import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import { PageContainer } from '@/components/ui/page-container';
import { StatusBadge } from '@/components/ui/status-badge';
import { SubjectChip } from '@/components/ui/subject-chip';
import { TextLink } from '@/components/ui/text-link';
import { formatLocalDateTime, formatTimeAgo, formatUtcRangeInLocalTime } from '@/lib/time/format';

import { REQUEST_UNAVAILABLE_MESSAGE } from '../error-messages';
import { useCancelRequest } from '../hooks/use-cancel-request';
import { useClaimRequest } from '../hooks/use-claim-request';
import { useRequestDetail } from '../hooks/use-request-detail';
import type { RequestDetail } from '../queries';

import { RequestActionPanel } from './request-action-panel';

type RequestDetailViewProps = {
  requestId: string;
  viewerId: string;
};

const BACK_BUTTON_LINK_CLASS =
  'inline-flex min-h-11 items-center justify-center rounded-button border border-outline bg-surface-container-lowest px-4 text-sm font-semibold text-on-surface hover:bg-surface-container-high focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary';

function RequestDetailSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading request" className="flex flex-col gap-4">
      <div className="rounded-card border border-outline-variant bg-surface-container-low p-6">
        <div className="flex flex-col gap-4">
          <div className="h-6 w-20 animate-pulse rounded-badge bg-surface-container-high" />
          <div className="flex gap-2">
            <div className="h-8 w-28 animate-pulse rounded-badge bg-surface-container-high" />
            <div className="h-8 w-24 animate-pulse rounded-badge bg-surface-container-high" />
          </div>
          <div className="h-4 w-full animate-pulse rounded-input bg-surface-container-high" />
          <div className="h-4 w-5/6 animate-pulse rounded-input bg-surface-container-high" />
          <div className="h-4 w-2/3 animate-pulse rounded-input bg-surface-container-high" />
        </div>
      </div>
    </div>
  );
}

type DetailHeaderProps = {
  // The unavailable state already ends with its own back button, so it skips the top link.
  showBackLink?: boolean;
};

function DetailHeader({ showBackLink = true }: DetailHeaderProps) {
  return (
    <div className="flex flex-col gap-2">
      {showBackLink ? (
        <TextLink href="/requests" weight="normal" className="self-start text-sm">
          Back to open requests
        </TextLink>
      ) : null}
      <h1 className="text-2xl font-semibold text-on-surface">Request</h1>
    </div>
  );
}

function RequestDetailContent({ detail }: { detail: RequestDetail }) {
  const avgRating = detail.requesterRatingCount > 0 ? detail.requesterAvgRating : null;

  return (
    <section
      aria-label="Request details"
      className="flex min-w-0 flex-1 flex-col gap-5 rounded-card border border-outline-variant bg-surface-container-lowest p-5 shadow-card sm:p-6"
    >
      <div className="flex flex-wrap items-center gap-2">
        <StatusBadge status={detail.status} />
      </div>

      {detail.subjects.length > 0 ? (
        <ul className="flex flex-wrap gap-2" aria-label="Request subjects">
          {detail.subjects.map((subject) => (
            <li key={subject.id}>
              <SubjectChip name={subject.name} tone="neutral" />
            </li>
          ))}
        </ul>
      ) : null}

      <p className="whitespace-pre-wrap break-words text-base text-on-surface">
        {detail.description}
      </p>

      <div className="flex flex-col gap-2 border-t border-outline-variant pt-4">
        <h2 className="text-sm font-semibold text-on-surface">Preferred times</h2>
        {detail.preferredTimes.length > 0 ? (
          <ul className="flex flex-col gap-1.5 text-sm text-on-surface">
            {detail.preferredTimes.map((range, index) => (
              <li key={`${range.start_utc}-${index}`}>
                {formatUtcRangeInLocalTime(range.start_utc, range.end_utc)}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-on-surface-variant">
            No preferred times: tutors will propose a time later.
          </p>
        )}
      </div>

      <div className="flex flex-col gap-1.5 border-t border-outline-variant pt-4 text-sm text-on-surface-variant">
        <div className="inline-flex items-center gap-1.5 font-medium text-on-surface">
          {avgRating !== null ? (
            <>
              <svg
                aria-hidden="true"
                viewBox="0 0 20 20"
                fill="currentColor"
                className="size-4 shrink-0 text-tertiary"
              >
                <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.286 3.957a1 1 0 0 0 .95.69h4.162c.969 0 1.371 1.24.588 1.81l-3.367 2.447a1 1 0 0 0-.364 1.118l1.286 3.957c.3.921-.755 1.688-1.54 1.118l-3.367-2.447a1 1 0 0 0-1.176 0l-3.367 2.447c-.784.57-1.838-.197-1.539-1.118l1.286-3.957a1 1 0 0 0-.364-1.118L2.063 9.384c-.783-.57-.38-1.81.588-1.81h4.162a1 1 0 0 0 .95-.69l1.286-3.957Z" />
              </svg>
              <span>
                Requester rating: {avgRating.toFixed(1)} ({detail.requesterRatingCount})
              </span>
            </>
          ) : (
            <span>No ratings yet</span>
          )}
        </div>
        <p>
          Posted <time dateTime={detail.createdAt}>{formatTimeAgo(detail.createdAt)}</time>
        </p>
        <p>
          {detail.status === 'expired' ? 'Expired ' : 'Expires '}
          <time dateTime={detail.expiresAt}>{formatLocalDateTime(detail.expiresAt)}</time>
        </p>
      </div>
    </section>
  );
}

export function RequestDetailView({ requestId, viewerId }: RequestDetailViewProps) {
  const detailQuery = useRequestDetail(viewerId, requestId);
  const claimMutation = useClaimRequest(viewerId);
  const cancelMutation = useCancelRequest(viewerId);

  if (detailQuery.isPending) {
    return (
      <PageContainer>
        <DetailHeader />
        <RequestDetailSkeleton />
      </PageContainer>
    );
  }

  if (detailQuery.isError) {
    return (
      <PageContainer>
        <DetailHeader />
        <ErrorState
          message={detailQuery.error.message}
          onRetry={() => {
            void detailQuery.refetch();
          }}
        />
      </PageContainer>
    );
  }

  const detail = detailQuery.data;
  if (!detail) {
    return (
      <PageContainer>
        <DetailHeader showBackLink={false} />
        {claimMutation.error ? (
          <div className="flex flex-col items-start gap-4 rounded-card border border-outline-variant bg-surface-container-lowest p-6 shadow-card">
            <p
              role="alert"
              className="rounded-card bg-error-container px-4 py-3 text-sm text-error-on-container"
            >
              {claimMutation.error.message}
            </p>
            <Link href="/requests" className={BACK_BUTTON_LINK_CLASS}>
              Back to open requests
            </Link>
          </div>
        ) : (
          <EmptyState
            message={REQUEST_UNAVAILABLE_MESSAGE}
            action={
              <Link href="/requests" className={BACK_BUTTON_LINK_CLASS}>
                Back to open requests
              </Link>
            }
          />
        )}
      </PageContainer>
    );
  }

  return (
    <PageContainer>
      <DetailHeader />
      <div className="flex flex-col gap-6 md:flex-row md:items-start">
        <RequestDetailContent detail={detail} />
        <RequestActionPanel
          detail={detail}
          viewerId={viewerId}
          hasJustClaimed={claimMutation.isSuccess}
          isClaimPending={claimMutation.isPending}
          claimError={claimMutation.error}
          isCancelPending={cancelMutation.isPending}
          cancelError={cancelMutation.error}
          onClaim={() => claimMutation.mutate(detail.id)}
          onCancel={() => cancelMutation.mutate(detail.id)}
        />
      </div>
    </PageContainer>
  );
}
