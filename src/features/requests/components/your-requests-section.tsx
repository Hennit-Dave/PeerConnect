'use client';

import Link from 'next/link';

import { CollapsibleSection } from '@/components/ui/collapsible-section';
import { countLabel } from '@/components/ui/count-label';
import { ErrorState } from '@/components/ui/error-state';
import { StatusBadge } from '@/components/ui/status-badge';
import { SubjectChip } from '@/components/ui/subject-chip';
import { formatTimeAgo } from '@/lib/time/format';

import { OWN_REQUESTS_LIMIT } from '../constants';
import { useOwnRequests } from '../hooks/use-own-requests';

type YourRequestsSectionProps = {
  viewerId: string;
};

const SECTION_TITLE = 'Your requests';
const REQUEST_NOUN = { one: 'request', other: 'requests' };

export function YourRequestsSection({ viewerId }: YourRequestsSectionProps) {
  const ownQuery = useOwnRequests(viewerId);

  if (ownQuery.isPending) {
    return (
      <CollapsibleSection sectionKey="requests-own" title={SECTION_TITLE} defaultOpen>
        <div
          aria-busy="true"
          aria-label="Loading your requests"
          className="h-24 animate-pulse rounded-card border border-outline-variant bg-surface-container-low"
        />
      </CollapsibleSection>
    );
  }

  if (ownQuery.isError) {
    return (
      <CollapsibleSection sectionKey="requests-own" title={SECTION_TITLE} defaultOpen>
        <ErrorState
          message={ownQuery.error.message}
          onRetry={() => {
            void ownQuery.refetch();
          }}
        />
      </CollapsibleSection>
    );
  }

  const items = ownQuery.data;
  if (items.length === 0) {
    return null;
  }

  return (
    <CollapsibleSection
      sectionKey="requests-own"
      title={SECTION_TITLE}
      defaultOpen
      // The merged list stops at the cap, so a full list may hide more (PRD §5).
      count={countLabel(items.length, items.length >= OWN_REQUESTS_LIMIT, REQUEST_NOUN)}
      className="border-b border-outline-variant pb-6"
    >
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
    </CollapsibleSection>
  );
}
