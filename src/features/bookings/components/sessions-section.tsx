import { CollapsibleSection } from '@/components/ui/collapsible-section';
import { countLabel } from '@/components/ui/count-label';
import { EmptyState } from '@/components/ui/empty-state';

import type { SessionListItem, SessionSection } from '../sessions-list';
import { SessionCard } from './session-card';

type SessionsSectionProps = {
  section: SessionSection;
  title: string;
  defaultOpen: boolean;
  /** Undefined while the list loads. */
  items: SessionListItem[] | undefined;
  isCapped: boolean;
  emptyCopy: string;
  capCopy: string;
};

const SESSION_NOUN = { one: 'session', other: 'sessions' };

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
  defaultOpen,
  items,
  isCapped,
  emptyCopy,
  capCopy,
}: SessionsSectionProps) {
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
    <CollapsibleSection
      sectionKey={`sessions-${section}`}
      title={title}
      defaultOpen={defaultOpen}
      count={items ? countLabel(items.length, isCapped, SESSION_NOUN) : undefined}
    >
      {renderItems()}
    </CollapsibleSection>
  );
}
