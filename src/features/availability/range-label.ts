export type RangeField = 'start' | 'end';

/**
 * The visible label of a time field, which is also its accessible name.
 * A day with several ranges numbers them, so no two fields share a name.
 */
export function rangeFieldLabel(
  dayLabel: string,
  field: RangeField,
  rangeIndex: number,
  rangeCount: number,
): string {
  if (rangeCount < 2) return `${dayLabel} ${field}`;
  return `${dayLabel} ${field}, range ${rangeIndex + 1}`;
}
