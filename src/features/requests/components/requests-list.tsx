'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';

import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import { PageContainer } from '@/components/ui/page-container';
import { TextLink } from '@/components/ui/text-link';

import { useOpenRequests } from '../hooks/use-open-requests';
import { useSubjectFilterOptions } from '../hooks/use-subject-filter-options';
import { RequestCard } from './request-card';
import { YourRequestsSection } from './your-requests-section';

type RequestsListProps = {
  viewerId: string;
};

function RequestsSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading open requests" className="flex flex-col gap-4">
      {[0, 1, 2].map((index) => (
        <div
          key={index}
          className="flex flex-col gap-3 rounded-card border border-outline-variant bg-surface-container-low p-4 sm:p-5"
        >
          <div className="flex gap-2">
            <div className="h-7 w-24 animate-pulse rounded-chip bg-surface-container-high" />
            <div className="h-7 w-20 animate-pulse rounded-chip bg-surface-container-high" />
          </div>
          <div className="h-4 w-full animate-pulse rounded-input bg-surface-container-high" />
          <div className="h-4 w-3/4 animate-pulse rounded-input bg-surface-container-high" />
          <div className="h-4 w-1/3 animate-pulse rounded-input bg-surface-container-high" />
        </div>
      ))}
    </div>
  );
}

const POST_LINK_CLASS =
  'inline-flex min-h-11 items-center justify-center rounded-button bg-secondary px-4 font-semibold text-secondary-on hover:brightness-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary';

export function RequestsList({ viewerId }: RequestsListProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const rawSubject = searchParams.get('subject')?.trim().toLowerCase() ?? '';
  const selectedSubject = rawSubject.length > 0 ? rawSubject : undefined;

  const { data: subjectOptions = [] } = useSubjectFilterOptions(viewerId);
  const {
    data,
    isLoading,
    isError,
    error,
    refetch,
    hasNextPage,
    fetchNextPage,
    isFetchingNextPage,
    isFetchNextPageError,
  } = useOpenRequests(viewerId, selectedSubject);

  const items = data?.pages.flat() ?? [];
  const activeOption = selectedSubject
    ? subjectOptions.find((option) => option.normalizedName === selectedSubject)
    : undefined;
  const activeSubjectLabel = activeOption?.name ?? selectedSubject ?? '';

  function handleSubjectChange(nextNormalized: string) {
    const params = new URLSearchParams(searchParams.toString());
    if (nextNormalized) {
      params.set('subject', nextNormalized);
    } else {
      params.delete('subject');
    }
    const query = params.toString();
    router.replace(query ? `/requests?${query}` : '/requests');
  }

  return (
    <PageContainer>
      <div className="flex flex-col gap-6">
        <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-col gap-1">
            <h1 className="font-display text-3xl font-bold text-on-surface">Open requests</h1>
            <p className="text-sm text-on-surface-variant">
              Browse open tutoring requests from other students.
            </p>
            <TextLink href="/availability">Set your availability</TextLink>
          </div>
          <Link href="/requests/new" className={POST_LINK_CLASS}>
            Post a request
          </Link>
        </header>

        <YourRequestsSection viewerId={viewerId} />

        <div className="flex flex-col gap-1.5 sm:max-w-xs">
          <label htmlFor="subject-filter" className="text-sm font-medium text-on-surface">
            Filter by subject
          </label>
          <div className="relative">
            <select
              id="subject-filter"
              value={selectedSubject ?? ''}
              onChange={(event) => handleSubjectChange(event.target.value)}
              className="min-h-11 w-full appearance-none rounded-input border border-outline bg-surface-container-lowest pl-3 pr-10 text-base text-on-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              <option value="">All subjects</option>
              {subjectOptions.map((option) => (
                <option key={option.id} value={option.normalizedName}>
                  {option.name}
                </option>
              ))}
              {selectedSubject && !activeOption ? (
                <option value={selectedSubject}>{selectedSubject}</option>
              ) : null}
            </select>
            {/* Native arrow is hidden (appearance-none) so its inset matches the text's left padding. */}
            <svg
              aria-hidden="true"
              viewBox="0 0 20 20"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="pointer-events-none absolute right-3 top-1/2 size-5 -translate-y-1/2 text-on-surface-variant"
            >
              <path d="m5 7.5 5 5 5-5" />
            </svg>
          </div>
        </div>

        {isLoading ? (
          <RequestsSkeleton />
        ) : isError && items.length === 0 ? (
          <ErrorState
            message={
              error instanceof Error ? error.message : 'Could not load open requests right now.'
            }
            onRetry={() => {
              void refetch();
            }}
          />
        ) : items.length === 0 ? (
          selectedSubject ? (
            <EmptyState
              message={`No open requests for ${activeSubjectLabel}.`}
              action={
                <Button type="button" variant="secondary" onClick={() => handleSubjectChange('')}>
                  Clear filter
                </Button>
              }
            />
          ) : (
            <EmptyState
              message="No open requests right now. Check back soon, or post your own."
              action={
                <Link href="/requests/new" className={POST_LINK_CLASS}>
                  Post a request
                </Link>
              }
            />
          )
        ) : (
          <div className="flex flex-col gap-6">
            <ul className="flex flex-col gap-4" aria-label="Open tutoring requests">
              {items.map((item) => (
                <li key={item.id}>
                  <RequestCard item={item} />
                </li>
              ))}
            </ul>

            {isFetchNextPageError ? (
              <ErrorState
                message="Could not load more requests. Please try again."
                onRetry={() => {
                  void fetchNextPage();
                }}
              />
            ) : null}

            {hasNextPage ? (
              <div className="flex justify-center">
                <Button
                  type="button"
                  variant="outline"
                  isPending={isFetchingNextPage}
                  onClick={() => {
                    void fetchNextPage();
                  }}
                >
                  {isFetchingNextPage ? 'Loading more…' : 'Load more'}
                </Button>
              </div>
            ) : null}
          </div>
        )}
      </div>
    </PageContainer>
  );
}
