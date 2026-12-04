import { formatLocalDateHeading, localDateKey } from './format';

export type LocalDateGroup<T> = {
  key: string;
  heading: string;
  items: T[];
};

/** Groups instants by calendar day in the given zone, keeping the order they arrive in. */
export function groupByLocalDate<T extends { startUtc: string }>(
  items: readonly T[],
  timeZone: string,
): LocalDateGroup<T>[] {
  const groups = new Map<string, T[]>();
  for (const item of items) {
    const key = localDateKey(item.startUtc, timeZone);
    const list = groups.get(key);
    if (list) list.push(item);
    else groups.set(key, [item]);
  }

  return [...groups.entries()].map(([key, grouped]) => ({
    key,
    heading: formatLocalDateHeading(grouped[0]?.startUtc ?? '', timeZone),
    items: grouped,
  }));
}
