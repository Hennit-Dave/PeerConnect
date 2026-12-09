import { formatLocalTimeOfDay } from '@/lib/time/format';
import { groupSlotRunsByLocalDate } from '@/lib/time/merge-slot-runs';
import { MAX_SLOTS_IN_WINDOW } from '@/lib/time/slot-window';

import type { AvailabilitySlot } from '../queries';

type SlotRunListProps = {
  id: string;
  slots: AvailabilitySlot[];
  timeZone: string;
};

/** The open details: one block per run of back-to-back slots, grouped by local day. */
export function SlotRunList({ id, slots, timeZone }: SlotRunListProps) {
  return (
    <div id={id} className="flex flex-col gap-4">
      <ul className="flex flex-col gap-4">
        {groupSlotRunsByLocalDate(slots, timeZone).map((day) => (
          <li key={day.key} className="flex flex-col gap-2">
            <h3 className="text-sm font-semibold text-on-surface">{day.heading}</h3>
            <ul className="flex flex-col gap-2">
              {day.items.map((run) => (
                <li
                  key={run.key}
                  className="flex min-h-11 items-center justify-between gap-3 rounded-card bg-surface-container-lowest px-3 py-2"
                >
                  <span className="text-sm text-on-surface">
                    {formatLocalTimeOfDay(run.startUtc, timeZone)} –{' '}
                    {formatLocalTimeOfDay(run.endUtc, timeZone)}
                  </span>
                  {run.isBooked ? (
                    <span className="inline-flex items-center rounded-badge bg-surface-container-high px-3 py-1 text-sm font-semibold text-on-surface">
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
    </div>
  );
}
