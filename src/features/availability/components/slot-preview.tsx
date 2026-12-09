'use client';

import { useId, useState } from 'react';
import ChevronDown from 'lucide-react/icons/chevron-down';

import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import { getBrowserTimeZone } from '@/lib/time/format';
import { groupByLocalDate } from '@/lib/time/group-by-local-date';

import type { AvailabilitySlot } from '../queries';
import { slotSummary } from '../slot-summary';
import { SlotRunList } from './slot-run-list';

type SlotPreviewProps = {
  slots: AvailabilitySlot[] | undefined;
  isPending: boolean;
  isError: boolean;
  errorMessage: string;
  onRetry: () => void;
};

const TOGGLE_CLASS =
  'inline-flex min-h-11 shrink-0 items-center gap-1 rounded-button px-3 text-sm font-semibold text-primary transition-colors duration-instant hover:bg-surface-container-high active:bg-surface-container-highest focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary';

/** "Your next 14 days": one summary line, with the merged blocks behind a toggle. */
export function SlotPreview({
  slots,
  isPending,
  isError,
  errorMessage,
  onRetry,
}: SlotPreviewProps) {
  const detailsId = useId();
  const [isOpen, setIsOpen] = useState(false);

  function renderBody() {
    if (isPending) {
      return (
        <p className="text-sm text-on-surface-variant" aria-busy="true">
          Loading your open slots…
        </p>
      );
    }
    if (isError) return <ErrorState message={errorMessage} onRetry={onRetry} />;
    if (!slots || slots.length === 0) return <EmptyState message="You have no open slots." />;

    const timeZone = getBrowserTimeZone();
    const openSlots = slots.filter((slot) => !slot.isBooked);
    const summary = slotSummary({
      openHours: openSlots.length,
      bookedHours: slots.length - openSlots.length,
      openDays: groupByLocalDate(openSlots, timeZone).length,
    });

    return (
      <>
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
          <p className="text-sm text-on-surface">{summary}</p>
          <button
            type="button"
            aria-expanded={isOpen}
            aria-controls={detailsId}
            onClick={() => setIsOpen((open) => !open)}
            className={TOGGLE_CLASS}
          >
            {isOpen ? 'Hide details' : 'Show details'}
            <ChevronDown
              aria-hidden="true"
              className={`size-5 shrink-0 transition-transform duration-short ease-standard motion-reduce:transition-none ${isOpen ? 'rotate-180' : ''}`}
            />
          </button>
        </div>
        {/* Closed means not rendered at all, so the page stays short. */}
        {isOpen ? <SlotRunList id={detailsId} slots={slots} timeZone={timeZone} /> : null}
      </>
    );
  }

  return (
    <section className="flex flex-col gap-3" aria-labelledby="next-14-days">
      <h2 id="next-14-days" className="text-xl font-semibold text-on-surface">
        Your next 14 days
      </h2>
      {renderBody()}
    </section>
  );
}
