import { toEpochMs } from '@/lib/time/countdown';

/**
 * "Your requests" on `/requests` comes from two queries: open requests, and claimed requests whose
 * session is still confirmed. Each is already capped, so merging them and cutting to the limit
 * keeps every live request that fits: finished sessions never reach either list (PRD §5, R-11).
 */
export type OwnRequestOrderKey = {
  id: string;
  createdAt: string;
};

/** Newest first. Equal times fall back to the id, so the order never flickers between loads. */
function newestFirst(a: OwnRequestOrderKey, b: OwnRequestOrderKey): number {
  const byTime = toEpochMs(b.createdAt) - toEpochMs(a.createdAt);
  if (byTime !== 0) return byTime;
  if (a.id === b.id) return 0;
  return a.id < b.id ? 1 : -1;
}

export function mergeOwnRequests<T extends OwnRequestOrderKey>(
  open: readonly T[],
  live: readonly T[],
  limit: number,
): T[] {
  const byId = new Map<string, T>();
  for (const item of [...open, ...live]) {
    if (!byId.has(item.id)) byId.set(item.id, item);
  }
  return [...byId.values()].sort(newestFirst).slice(0, Math.max(0, limit));
}
