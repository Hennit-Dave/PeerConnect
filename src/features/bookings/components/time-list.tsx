import { PendingButton } from '@/components/ui/pending-button';
import { isWithinUtcRanges } from '@/lib/time/calendar';
import { formatLocalSession, formatLocalTimeSpan, type UtcTimeRange } from '@/lib/time/format';

import type { BookableSlot } from '../queries';

/** The words of the in-page confirm step, so booking and rescheduling share one list. */
export type SlotChoiceCopy = {
  /** The question under the chosen time, given that time in the viewer's zone. */
  confirm: (chosenSession: string) => string;
  action: string;
  pendingAction: string;
};

type TimeListProps = {
  heading: string;
  slots: readonly BookableSlot[];
  timeZone: string;
  preferredTimes: readonly UtcTimeRange[];
  selectedSlotId: string | null;
  isBooking: boolean;
  copy: SlotChoiceCopy;
  onSelect: (slotId: string) => void;
  onBook: (slotId: string) => void;
};

const TIME_CLASS =
  'flex min-h-11 w-full flex-col items-center justify-center rounded-button border px-3 py-2 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary';
const SELECTED_CLASS = 'border-primary bg-primary-container text-primary-on-container';
const UNSELECTED_CLASS =
  'border-outline bg-surface-container-lowest text-on-surface hover:bg-surface-container-high';

export function TimeList({
  heading,
  slots,
  timeZone,
  preferredTimes,
  selectedSlotId,
  isBooking,
  copy,
  onSelect,
  onBook,
}: TimeListProps) {
  return (
    <section aria-labelledby="open-times" className="flex flex-col gap-3">
      <h2 id="open-times" className="text-base font-semibold text-on-surface">
        {heading}
      </h2>
      <ul className="flex flex-col gap-2">
        {slots.map((slot) => {
          const isSelected = slot.id === selectedSlotId;
          return (
            <li key={slot.id} className="flex flex-col gap-2">
              <button
                type="button"
                aria-pressed={isSelected}
                aria-disabled={isBooking}
                onClick={() => onSelect(slot.id)}
                className={`${TIME_CLASS} ${isSelected ? SELECTED_CLASS : UNSELECTED_CLASS}`}
              >
                <span>{formatLocalTimeSpan(slot.startUtc, slot.endUtc, timeZone)}</span>
                {isWithinUtcRanges(slot.startUtc, slot.endUtc, preferredTimes) ? (
                  <span className="text-xs font-normal">Matches a time you asked for</span>
                ) : null}
              </button>
              {isSelected ? (
                <div className="flex flex-col gap-2 rounded-card bg-surface-container-low p-3">
                  <p className="text-sm text-on-surface">
                    {copy.confirm(formatLocalSession(slot.startUtc, slot.endUtc, timeZone))}
                  </p>
                  <PendingButton isPending={isBooking} onClick={() => onBook(slot.id)}>
                    {isBooking ? copy.pendingAction : copy.action}
                  </PendingButton>
                </div>
              ) : null}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
