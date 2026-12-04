import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import { formatLocalTimeOfDay, getBrowserTimeZone } from '@/lib/time/format';
import { groupByLocalDate } from '@/lib/time/group-by-local-date';
import { MAX_SLOTS_IN_WINDOW } from '@/lib/time/slot-window';

import type { AvailabilitySlot } from '../queries';

type SlotPreviewProps = {
  slots: AvailabilitySlot[] | undefined;
  isPending: boolean;
  isError: boolean;
  errorMessage: string;
  onRetry: () => void;
};

export function SlotPreview({
  slots,
  isPending,
  isError,
  errorMessage,
  onRetry,
}: SlotPreviewProps) {
  const timeZone = getBrowserTimeZone();

  return (
    <section className="flex flex-col gap-3" aria-labelledby="next-14-days">
      <h2 id="next-14-days" className="text-xl font-semibold text-on-surface">
        Your next 14 days
      </h2>
      {isPending ? (
        <p className="text-sm text-on-surface-variant" aria-busy="true">
          Loading your open slots…
        </p>
      ) : isError ? (
        <ErrorState message={errorMessage} onRetry={onRetry} />
      ) : !slots || slots.length === 0 ? (
        <EmptyState message="You have no open slots." />
      ) : (
        <>
          <ul className="flex flex-col gap-4">
            {groupByLocalDate(slots, timeZone).map((group) => (
              <li key={group.key} className="flex flex-col gap-2">
                <h3 className="text-sm font-semibold text-on-surface">{group.heading}</h3>
                <ul className="flex flex-col gap-2">
                  {group.items.map((slot) => (
                    <li
                      key={slot.id}
                      className="flex min-h-11 items-center justify-between gap-3 rounded-card bg-surface-container-lowest px-3 py-2"
                    >
                      <span className="text-sm text-on-surface">
                        {formatLocalTimeOfDay(slot.startUtc, timeZone)} –{' '}
                        {formatLocalTimeOfDay(slot.endUtc, timeZone)}
                      </span>
                      {slot.isBooked ? (
                        <span className="inline-flex min-h-11 items-center rounded-chip bg-surface-container-high px-3 text-sm font-semibold text-on-surface">
                          Booked
                        </span>
                      ) : null}
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
          {slots.length === MAX_SLOTS_IN_WINDOW ? (
            <p className="text-sm text-on-surface-variant">
              This list shows the first {MAX_SLOTS_IN_WINDOW} hours.
            </p>
          ) : null}
        </>
      )}
    </section>
  );
}
