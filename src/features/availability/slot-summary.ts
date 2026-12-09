export type SlotSummaryCounts = {
  /** One-hour slots with `isBooked === false`. */
  openHours: number;
  bookedHours: number;
  /** Calendar days, in the viewer's zone, with at least one open hour. */
  openDays: number;
};

function plural(count: number, one: string, many: string): string {
  return count === 1 ? one : many;
}

function openPart(openHours: number, openDays: number): string {
  if (openHours === 0) return 'No open hours';
  const hours = `${openHours} open ${plural(openHours, 'hour', 'hours')}`;
  if (openDays === 1) return `${hours} on 1 day`;
  return `${hours} across ${openDays} days`;
}

/**
 * "6 open hours across 2 days · 2 hours booked". Counted in hours and days so it matches the
 * merged blocks below it. Never called with nothing at all: the empty state covers that.
 */
export function slotSummary({ openHours, bookedHours, openDays }: SlotSummaryCounts): string {
  const open = openPart(openHours, openDays);
  if (bookedHours === 0) return open;
  return `${open} · ${bookedHours} ${plural(bookedHours, 'hour', 'hours')} booked`;
}
