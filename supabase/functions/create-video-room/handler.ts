// PRD §9, R-10, DB-13. Creates one Digital Samba room for a booking and stores its URL once.
// Called only by the database (trigger and get_call_access) through invoke_edge_function.
import { requireEnv, safeEqual } from '../_shared/guard.ts';
import { createRoom, deleteRoom, type Fetch } from './digital-samba.ts';

export type BookingForRoom = {
  status: string;
  scheduled_start_utc: string | null;
  scheduled_end_utc: string | null;
  daily_room_url: string | null;
};

// The two database steps, so tests can stub them. index.ts backs them with the service role.
export type BookingStore = {
  load(bookingId: string): Promise<BookingForRoom | null>;
  // One statement: update ... where id = $2 and daily_room_url is null returning id.
  storeUrlIfEmpty(bookingId: string, url: string): Promise<boolean>;
};

export type Deps = { fetch: Fetch; store: BookingStore };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function readBookingId(body: unknown): string | null {
  if (typeof body !== 'object' || body === null || Array.isArray(body)) return null;
  const keys = Object.keys(body);
  if (keys.length !== 1 || keys[0] !== 'booking_id') return null;
  const value = (body as Record<string, unknown>).booking_id;
  return typeof value === 'string' && UUID.test(value) ? value : null;
}

function needsRoom(booking: BookingForRoom | null): boolean {
  return (
    booking !== null &&
    booking.status === 'confirmed' &&
    booking.scheduled_start_utc !== null &&
    booking.scheduled_end_utc !== null &&
    booking.daily_room_url === null
  );
}

const done = (status: 'created' | 'skipped' | 'exists') => Response.json({ status });
const fail = (code: number, text: string) => new Response(text, { status: code });

// Best effort: a room left behind is harmless, so a failed delete is only logged.
async function discardRoom(deps: Deps, roomId: string, bookingId: string): Promise<void> {
  try {
    await deleteRoom(deps.fetch, roomId);
  } catch {
    console.error('create_video_room_delete_failed', bookingId);
  }
}

export function createHandler(deps: Deps): (req: Request) => Promise<Response> {
  return async (req) => {
    try {
      const sent = req.headers.get('x-cron-secret') ?? '';
      if (!safeEqual(sent, requireEnv('CRON_SECRET'))) return fail(403, 'forbidden');
      if (req.method !== 'POST') return fail(405, 'method not allowed');

      const bookingId = readBookingId(await req.json().catch(() => null));
      if (bookingId === null) return fail(400, 'bad request');

      let booking;
      try {
        booking = await deps.store.load(bookingId);
      } catch {
        console.error('create_video_room_load_failed', bookingId);
        return fail(500, 'error');
      }
      if (!needsRoom(booking)) {
        console.info('create_video_room_skipped', bookingId);
        return done('skipped');
      }

      let room;
      try {
        room = await createRoom(deps.fetch);
      } catch {
        console.error('create_video_room_provider_failed', bookingId);
        return fail(502, 'error');
      }

      let stored;
      try {
        stored = await deps.store.storeUrlIfEmpty(bookingId, room.url);
      } catch {
        console.error('create_video_room_store_failed', bookingId);
        await discardRoom(deps, room.id, bookingId);
        return fail(500, 'error');
      }
      if (!stored) {
        console.info('create_video_room_race_lost', bookingId);
        await discardRoom(deps, room.id, bookingId);
        return done('exists');
      }

      console.info('create_video_room_created', bookingId);
      return done('created');
    } catch {
      return fail(500, 'error');
    }
  };
}
