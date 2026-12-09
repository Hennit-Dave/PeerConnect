import { groupByLocalDate, type LocalDateGroup } from './group-by-local-date';

type RunnableSlot = {
  id: string;
  startUtc: string;
  endUtc: string;
  isBooked: boolean;
};

/** Back-to-back slots of one kind, shown as one block. Times stay UTC (N-20). */
export type SlotRun = {
  /** The first slot's id, stable for list keys. */
  key: string;
  startUtc: string;
  endUtc: string;
  isBooked: boolean;
  slotCount: number;
};

function instant(iso: string): number {
  return Date.parse(iso);
}

/**
 * Merges back-to-back slots into runs. Two slots join when the first ends at the instant the
 * next starts and both are open or both are booked; a gap or a change of `isBooked` starts a
 * new run. Compared as instants, so `Z` and `+00:00` spellings of one time still join.
 */
export function mergeSlotRuns(slots: readonly RunnableSlot[]): SlotRun[] {
  const ordered = [...slots].sort((a, b) => instant(a.startUtc) - instant(b.startUtc));
  const runs: SlotRun[] = [];

  for (const slot of ordered) {
    const last = runs.at(-1);
    const isJoined =
      last !== undefined &&
      last.isBooked === slot.isBooked &&
      instant(last.endUtc) === instant(slot.startUtc);

    if (last && isJoined) {
      last.endUtc = slot.endUtc;
      last.slotCount += 1;
      continue;
    }
    runs.push({
      key: slot.id,
      startUtc: slot.startUtc,
      endUtc: slot.endUtc,
      isBooked: slot.isBooked,
      slotCount: 1,
    });
  }

  return runs;
}

/**
 * Groups by calendar day in the zone first, then merges inside each day, so a run never
 * crosses midnight in the viewer's zone.
 */
export function groupSlotRunsByLocalDate(
  slots: readonly RunnableSlot[],
  timeZone: string,
): LocalDateGroup<SlotRun>[] {
  return groupByLocalDate(slots, timeZone).map((group) => ({
    key: group.key,
    heading: group.heading,
    items: mergeSlotRuns(group.items),
  }));
}
