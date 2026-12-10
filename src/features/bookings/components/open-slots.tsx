import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import { getBrowserTimeZone, type UtcTimeRange } from '@/lib/time/format';
import { formatTimeZoneName } from '@/lib/time/zone-name';
import { groupByLocalDate } from '@/lib/time/group-by-local-date';

import type { BookableSlot } from '../queries';
import { SlotCalendar } from './slot-calendar';
import { TimeList, type SlotChoiceCopy } from './time-list';

type OpenSlotsProps = {
  slots: BookableSlot[] | undefined;
  isPending: boolean;
  errorMessage: string | null;
  onRetry: () => void;
  preferredTimes: readonly UtcTimeRange[];
  dayKey: string | null;
  slotId: string | null;
  isBooking: boolean;
  copy: SlotChoiceCopy;
  emptyMessage: string;
  onChooseDay: (dayKey: string) => void;
  onChooseSlot: (slotId: string) => void;
  onBook: (slotId: string) => void;
};

/** The loading, error, empty and calendar states of the tutor's open slots (C-14). */
export function OpenSlots(props: OpenSlotsProps) {
  if (props.isPending) {
    return (
      <p className="text-sm text-on-surface-variant" aria-busy="true">
        Loading open times…
      </p>
    );
  }
  if (props.errorMessage !== null) {
    return <ErrorState message={props.errorMessage} onRetry={props.onRetry} />;
  }

  const timeZone = getBrowserTimeZone();
  const days = groupByLocalDate(props.slots ?? [], timeZone);
  // The link back to the request sits above this, in the screen header.
  if (days.length === 0) return <EmptyState message={props.emptyMessage} />;

  const selectedDay = days.find((day) => day.key === props.dayKey);

  return (
    <div className="flex flex-col gap-6 sm:flex-row sm:items-start">
      <div className="flex w-full flex-col gap-3 sm:w-80 sm:shrink-0">
        <SlotCalendar
          openKeys={new Set(days.map((day) => day.key))}
          selectedKey={selectedDay?.key ?? null}
          firstOpenKey={days[0]?.key ?? null}
          onSelect={props.onChooseDay}
        />
        <p className="text-sm text-on-surface-variant">
          Times are shown in {formatTimeZoneName(timeZone)}.
        </p>
      </div>
      <div className="min-w-0 flex-1">
        {selectedDay ? (
          <TimeList
            heading={selectedDay.heading}
            slots={selectedDay.items}
            timeZone={timeZone}
            preferredTimes={props.preferredTimes}
            selectedSlotId={props.slotId}
            isBooking={props.isBooking}
            copy={props.copy}
            onSelect={props.onChooseSlot}
            onBook={props.onBook}
          />
        ) : (
          <p className="text-sm text-on-surface-variant">Choose a day to see its times.</p>
        )}
      </div>
    </div>
  );
}
