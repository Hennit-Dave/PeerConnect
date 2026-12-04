import Link from 'next/link';

import { SubjectChip } from '@/components/ui/subject-chip';
import { formatTimeAgo } from '@/lib/time/format';

import type { OpenRequestListItem } from '../queries';

type RequestCardProps = {
  item: OpenRequestListItem;
};

export function RequestCard({ item }: RequestCardProps) {
  const avgRating = item.requesterRatingCount > 0 ? item.requesterAvgRating : null;
  const ratingLabel =
    avgRating !== null
      ? `${avgRating.toFixed(1)} (${item.requesterRatingCount})`
      : 'No ratings yet';
  const firstSubject = item.subjects[0]?.name ?? 'Tutoring';
  const excerpt =
    item.description.length > 80 ? `${item.description.slice(0, 80)}…` : item.description;

  return (
    <article>
      <Link
        href={`/requests/${item.id}`}
        aria-label={`${firstSubject} request: ${excerpt}`}
        className="flex min-h-11 flex-col gap-3 rounded-card border border-outline-variant bg-surface-container-lowest p-4 shadow-card transition-colors duration-instant hover:border-outline hover:bg-surface-container-low focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary sm:p-5"
      >
        {item.subjects.length > 0 ? (
          <ul className="flex flex-wrap gap-2" aria-label="Request subjects">
            {item.subjects.map((subject) => (
              <li key={subject.id}>
                <SubjectChip name={subject.name} tone="neutral" />
              </li>
            ))}
          </ul>
        ) : null}

        <p className="line-clamp-3 break-words text-base text-on-surface">{item.description}</p>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-outline-variant pt-3 text-sm text-on-surface-variant">
          <span className="inline-flex items-center gap-1.5 font-medium text-on-surface">
            {avgRating !== null ? (
              <svg
                aria-hidden="true"
                viewBox="0 0 20 20"
                fill="currentColor"
                className="size-4 shrink-0 text-tertiary"
              >
                <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.286 3.957a1 1 0 0 0 .95.69h4.162c.969 0 1.371 1.24.588 1.81l-3.367 2.447a1 1 0 0 0-.364 1.118l1.286 3.957c.3.921-.755 1.688-1.54 1.118l-3.367-2.447a1 1 0 0 0-1.176 0l-3.367 2.447c-.784.57-1.838-.197-1.539-1.118l1.286-3.957a1 1 0 0 0-.364-1.118L2.063 9.384c-.783-.57-.38-1.81.588-1.81h4.162a1 1 0 0 0 .95-.69l1.286-3.957Z" />
              </svg>
            ) : null}
            <span>{ratingLabel}</span>
          </span>
          <time dateTime={item.createdAt}>{formatTimeAgo(item.createdAt)}</time>
        </div>
      </Link>
    </article>
  );
}
