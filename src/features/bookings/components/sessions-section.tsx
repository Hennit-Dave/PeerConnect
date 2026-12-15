import { EmptyState } from '@/components/ui/empty-state';

import type { SessionListItem, SessionSection } from '../sessions-list';
import { SessionCard } from './session-card';

type SessionsSectionProps = {
  section: SessionSection;
  title: string;
  /** Undefined while the list loads. */
  items: SessionListItem[] | undefined;
  isCapped: boolean;
  emptyCopy: string;
  capCopy: string;
};

function SectionSkeleton({ title }: { title: string }) {
  return (
    <div
      role="status"
      aria-label={`Loading ${title.toLowerCase()} sessions`}
      className="flex flex-col gap-3"
    >
      {[0, 1].map((key) => (
        <div
          key={key}
          className="h-36 animate-pulse rounded-card bg-surface-container-high motion-reduce:animate-none"
        />
      ))}
    </div>
  );
}

export function SessionsSection({
  section,
  title,
  items,
  isCapped,
  emptyCopy,
  capCopy,
}: SessionsSectionProps) {
  const headingId = `sessions-${section}-heading`;

  function renderItems() {
    if (!items) return <SectionSkeleton title={title} />;
    if (items.length === 0) return <EmptyState message={emptyCopy} />;

    return (
      <>
        <ul className="flex flex-col gap-3">
          {items.map((item) => (
            <li key={item.id}>
              <SessionCard item={item} section={section} />
            </li>
          ))}
        </ul>
        {isCapped ? <p className="text-sm text-on-surface-variant">{capCopy}</p> : null}
      </>
    );
  }

  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-3">
      <h2 id={headingId} className="text-lg font-semibold text-on-surface">
        {title}
      </h2>
      {renderItems()}
    </section>
  );
}
