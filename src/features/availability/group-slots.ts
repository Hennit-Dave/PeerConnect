import { formatLocalDateHeading, localDateKey } from '@/lib/time/format';

import type { AvailabilitySlot } from './queries';

export type SlotGroup = {
  key: string;
  heading: string;
  slots: AvailabilitySlot[];
};

export function groupSlotsByLocalDate(
  slots: readonly AvailabilitySlot[],
  timeZone: string,
): SlotGroup[] {
  const groups = new Map<string, AvailabilitySlot[]>();
  for (const slot of slots) {
    const key = localDateKey(slot.startUtc, timeZone);
    const list = groups.get(key);
    if (list) list.push(slot);
    else groups.set(key, [slot]);
  }

  return [...groups.entries()].map(([key, items]) => ({
    key,
    heading: formatLocalDateHeading(items[0]?.startUtc ?? '', timeZone),
    slots: items,
  }));
}
