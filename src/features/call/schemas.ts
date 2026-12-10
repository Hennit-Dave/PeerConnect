import { isUuid } from '@/lib/text/is-uuid';

/** The states `get_call_access` answers with (PRD §9, N-15). The server's clock decides. */
export const CALL_STATES = [
  'waiting_for_time',
  'too_early',
  'preparing',
  'ready',
  'ended',
] as const;
export type CallState = (typeof CALL_STATES)[number];

export type CallAccess = {
  state: CallState;
  opensAtUtc: string | null;
  startsAtUtc: string | null;
  endsAtUtc: string | null;
  /** Set only when `state` is 'ready'. */
  roomUrl: string | null;
};

type Row = Record<string, unknown>;

const isRow = (value: unknown): value is Row => typeof value === 'object' && value !== null;
const isCallState = (value: unknown): value is CallState =>
  typeof value === 'string' && (CALL_STATES as readonly string[]).includes(value);
const optionalString = (value: unknown): string | null | undefined =>
  value === null ? null : typeof value === 'string' ? value : undefined;

function isHttpsUrl(value: string): boolean {
  try {
    return new URL(value).protocol === 'https:';
  } catch {
    return false;
  }
}

/**
 * Checks the one row `get_call_access` returns (C-10). Anything unexpected is null, so the
 * screen shows its error state instead of guessing. A room URL counts only in 'ready'.
 */
export function parseCallAccess(rows: unknown): CallAccess | null {
  if (!Array.isArray(rows) || rows.length !== 1) return null;
  const [row] = rows;
  if (!isRow(row) || !isCallState(row.state)) return null;

  const opensAtUtc = optionalString(row.opens_at);
  const startsAtUtc = optionalString(row.starts_at);
  const endsAtUtc = optionalString(row.ends_at);
  const roomUrl = optionalString(row.room_url);
  if (opensAtUtc === undefined || startsAtUtc === undefined || endsAtUtc === undefined) return null;
  if (roomUrl === undefined) return null;

  const isReady = row.state === 'ready';
  if (isReady !== (roomUrl !== null)) return null;
  if (roomUrl !== null && !isHttpsUrl(roomUrl)) return null;
  if (row.state === 'too_early' && opensAtUtc === null) return null;

  return { state: row.state, opensAtUtc, startsAtUtc, endsAtUtc, roomUrl };
}

/** A booking id from the URL must be a plain uuid before it reaches a query (SEC-12). */
export function parseBookingId(raw: string): string | null {
  return isUuid(raw) ? raw.toLowerCase() : null;
}

/**
 * True when a Digital Samba event says this device left the room: `userLeft` for the local
 * user, as the SDK reports it (`data.type === 'local'`). Remote users leaving are ignored.
 */
export function isLocalLeave(event: unknown): boolean {
  if (!isRow(event) || !isRow(event.data)) return false;
  return event.data.type === 'local';
}
