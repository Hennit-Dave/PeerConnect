'use client';

import Link from 'next/link';

import { ErrorState } from '@/components/ui/error-state';
import { StatusBadge } from '@/components/ui/status-badge';
import { SubjectChip } from '@/components/ui/subject-chip';
import { formatTimeAgo } from '@/lib/time/format';

import { useOwnRequests } from '../hooks/use-own-requests';

type YourRequestsSectionProps = {
  viewerId: string;
};

export function YourRequestsSection({ viewerId }: YourRequestsSectionProps) {
  const ownQuery = useOwnRequests(viewerId);

  if (ownQuery.isPending) {
    return (
      <section aria-labelledby="your-requests-heading" className="flex flex-col gap-3">
        <h2 id="your-requests-heading" className="text-lg font-semibold text-on-surface">
          Your requests
        </h2>
        <div
          aria-busy="true"
          aria-label="Loading your requests"
          className="h-24 animate-pulse rounded-card border border-outline-variant bg-surface-container-low"
        />
      </section>
    );
  }

  if (ownQuery.isError) {
    return (
      <section aria-labelledby="your-requests-heading" className="flex flex-col gap-3">
        <h2 id="your-requests-heading" className="text-lg font-semibold text-on-surface">
          Your requests
        </h2>
        <ErrorState
          message={ownQuery.error.message}
          onRetry={() => {
            void ownQuery.refetch();
          }}
        />
      </section>
    );
  }

  const items = ownQuery.data;
  if (items.length === 0) {
    return null;
  }

  return (
    <section
      aria-labelledby="your-requests-heading"
      className="flex flex-col gap-3 border-b border-outline-variant pb-6"
    >
      <h2 id="your-requests-heading" className="text-lg font-semibold text-on-surface">
        Your requests
      </h2>
      <ul className="flex flex-col gap-3" aria-label="Your requests">
        {items.map((item) => {
          const firstSubject = item.subjects[0]?.name ?? 'Tutoring';
          const excerpt =
            item.description.length > 80 ? `${item.description.slice(0, 80)}…` : item.description;

          return (
            <li key={item.id}>
              <article>
                <Link
                  href={`/requests/${item.id}`}
                  aria-label={`Your ${firstSubject} request (${item.status}): ${excerpt}`}
                  className="flex min-h-11 flex-col gap-2.5 rounded-card border border-outline-variant bg-surface-container-lowest p-4 shadow-card transition-colors duration-instant hover:border-outline hover:bg-surface-container-low focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    {item.subjects.length > 0 ? (
                      <ul className="flex flex-wrap gap-2" aria-label="Request subjects">
                        {item.subjects.map((subject) => (
                          <li key={subject.id}>
                            <SubjectChip name={subject.name} tone="neutral" />
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <span />
                    )}
                    <StatusBadge status={item.status} />
                  </div>

                  <p className="line-clamp-2 break-words text-sm text-on-surface">
                    {item.description}
                  </p>

                  <time dateTime={item.createdAt} className="text-xs text-on-surface-variant">
                    Posted {formatTimeAgo(item.createdAt)}
                  </time>
                </Link>
              </article>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
