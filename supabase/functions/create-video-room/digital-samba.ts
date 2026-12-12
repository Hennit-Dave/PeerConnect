// The only place that talks to Digital Samba's REST API (B-06, R-10).
// Property names come from https://developer.digitalsamba.com/rest-api (checked 2026-12-10).
import { requireEnv } from '../_shared/guard.ts';

export type Fetch = typeof fetch;

export type Room = { id: string; url: string };

const ROOMS_ENDPOINT = 'https://api.digitalsamba.com/api/v1/rooms';
const ROOM_HOST_SUFFIX = '.digitalsamba.com';
const TIMEOUT_MS = 10_000;

// SEC-15. No friendly_url is sent, so the provider generates the room name. 'public' needs no
// token: the URL itself is the key, and it leaves the database only in state 'ready' (N-15).
export const ROOM_SETTINGS = {
  privacy: 'public',
  max_participants: 2,
  recordings_enabled: false,
  transcription_enabled: false,
  restream_enabled: false,
} as const;

function authHeader(): string {
  const team = requireEnv('DIGITAL_SAMBA_TEAM_ID');
  const key = requireEnv('DIGITAL_SAMBA_DEVELOPER_KEY');
  return `Basic ${btoa(`${team}:${key}`)}`;
}

// Only an https URL on the provider's own domain is stored, so the call frame's CSP still fits.
function isRoomUrl(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && url.hostname.endsWith(ROOM_HOST_SUFFIX);
  } catch {
    return false;
  }
}

// Errors carry fixed codes only. The response body is never read into a message or a log.
export async function createRoom(fetchFn: Fetch): Promise<Room> {
  const response = await fetchFn(ROOMS_ENDPOINT, {
    method: 'POST',
    headers: {
      Authorization: authHeader(),
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify(ROOM_SETTINGS),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!response.ok) {
    await response.body?.cancel();
    throw new Error('provider_create_failed');
  }

  const data: unknown = await response.json().catch(() => null);
  if (typeof data !== 'object' || data === null) {
    throw new Error('provider_bad_response');
  }
  const { id, room_url: url } = data as Record<string, unknown>;
  if (typeof id !== 'string' || id === '' || !isRoomUrl(url)) {
    throw new Error('provider_bad_response');
  }
  return { id, url };
}

export async function deleteRoom(fetchFn: Fetch, id: string): Promise<void> {
  const response = await fetchFn(`${ROOMS_ENDPOINT}/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: { Authorization: authHeader() },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  await response.body?.cancel();
  if (!response.ok) {
    throw new Error('provider_delete_failed');
  }
}
