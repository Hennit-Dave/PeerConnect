'use client';

import ChevronDown from 'lucide-react/icons/chevron-down';
import { useId, type ReactNode } from 'react';

import { isSectionOpen, useSectionOpenStore, type SectionKey } from '@/stores/section-open-store';

import type { CountLabel } from './count-label';

type CollapsibleSectionProps = {
  sectionKey: SectionKey;
  title: string;
  defaultOpen: boolean;
  /** Undefined while the group loads: the header then shows no count. */
  count?: CountLabel;
  className?: string;
  children: ReactNode;
};

/**
 * A headed group that opens and closes. The count stays in the header either way. When the
 * group is closed its content is `hidden`, so it is neither shown, focusable nor read aloud.
 */
export function CollapsibleSection({
  sectionKey,
  title,
  defaultOpen,
  count,
  className = '',
  children,
}: CollapsibleSectionProps) {
  const isOpen = useSectionOpenStore((store) =>
    isSectionOpen(store.openState, sectionKey, defaultOpen),
  );
  const toggle = useSectionOpenStore((store) => store.toggle);
  const baseId = useId();
  const headingId = `${baseId}-heading`;
  const panelId = `${baseId}-panel`;

  return (
    <section aria-labelledby={headingId} className={`flex flex-col gap-3 ${className}`}>
      <h2 id={headingId} className="text-lg font-semibold text-on-surface">
        <button
          type="button"
          aria-expanded={isOpen}
          aria-controls={panelId}
          onClick={() => toggle(sectionKey, defaultOpen)}
          className="flex min-h-11 w-full items-center gap-2 rounded-input text-left transition-colors duration-instant hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:text-primary motion-reduce:transition-none"
        >
          {/* Title and chip flow as one line of text, so large text wraps between words. */}
          <span className="min-w-0 flex-1 break-words">
            {title}
            {count ? (
              <>
                {' '}
                <span
                  aria-hidden="true"
                  className="inline-block rounded-badge bg-surface-container-high px-2 py-0.5 align-middle text-xs font-semibold text-on-surface"
                >
                  {count.label}
                </span>
                <span className="sr-only">, {count.spokenLabel}</span>
              </>
            ) : null}
          </span>
          <ChevronDown
            aria-hidden="true"
            className={`size-5 shrink-0 text-on-surface-variant transition-transform duration-short ease-standard motion-reduce:transition-none ${isOpen ? 'rotate-180' : ''}`}
          />
        </button>
      </h2>
      <div id={panelId} hidden={!isOpen} className="flex flex-col gap-3">
        {children}
      </div>
    </section>
  );
}
