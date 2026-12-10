// Run: deno test --allow-env supabase/functions/create-video-room/
// Every provider call is stubbed. The env values below are fakes for the test only.
import { type BookingForRoom, createHandler } from './handler.ts';
import { ROOM_SETTINGS } from './digital-samba.ts';

Deno.env.set('CRON_SECRET', 'test-cron-secret');
Deno.env.set('DIGITAL_SAMBA_TEAM_ID', 'test-team');
Deno.env.set('DIGITAL_SAMBA_DEVELOPER_KEY', 'test-key');

const BOOKING_ID = '6f1c2b1e-3d4a-4b5c-8d9e-0a1b2c3d4e5f';
const ROOM_URL = 'https://peerconnect.digitalsamba.com/qQJbdgI7tQsUwzhHS2cC5YeOZWwL05FT';
const ROOM_ID = '9a8b7c6d-5e4f-4a3b-9c2d-1e0f9a8b7c6d';

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

type Call = { url: string; method: string; body: string | null; auth: string | null };

function fakeFetch(createStatus = 200, createBody: unknown = { id: ROOM_ID, room_url: ROOM_URL }) {
  const calls: Call[] = [];
  const fn = (input: string | URL | Request, init?: RequestInit) => {
    const headers = new Headers(init?.headers);
    const method = init?.method ?? 'GET';
    calls.push({
      url: String(input),
      method,
      body: typeof init?.body === 'string' ? init.body : null,
      auth: headers.get('Authorization'),
    });
    if (method === 'DELETE') return Promise.resolve(new Response(null, { status: 204 }));
    return Promise.resolve(Response.json(createBody, { status: createStatus }));
  };
  return { fn: fn as typeof fetch, calls };
}

function fakeStore(booking: BookingForRoom | null, storeResult = true) {
  const stored: string[] = [];
  return {
    stored,
    store: {
      load: () => Promise.resolve(booking),
      storeUrlIfEmpty: (_id: string, url: string) => {
        if (storeResult) stored.push(url);
        return Promise.resolve(storeResult);
      },
    },
  };
}

const ready: BookingForRoom = {
  status: 'confirmed',
  scheduled_start_utc: '2026-12-11T15:00:00Z',
  scheduled_end_utc: '2026-12-11T16:00:00Z',
  daily_room_url: null,
};

function request(opts: { secret?: string | null; method?: string; body?: string } = {}) {
  const headers = new Headers({ 'Content-Type': 'application/json' });
  const secret = opts.secret === undefined ? 'test-cron-secret' : opts.secret;
  if (secret !== null) headers.set('x-cron-secret', secret);
  const method = opts.method ?? 'POST';
  return new Request('http://local/functions/v1/create-video-room', {
    method,
    headers,
    body: method === 'GET' ? undefined : (opts.body ?? JSON.stringify({ booking_id: BOOKING_ID })),
  });
}

// Silences the handler's event-name logs while a test runs.
async function quietly<T>(run: () => Promise<T>): Promise<T> {
  const { info, error } = console;
  console.info = () => {};
  console.error = () => {};
  try {
    return await run();
  } finally {
    console.info = info;
    console.error = error;
  }
}

async function run(
  req: Request,
  booking: BookingForRoom | null = ready,
  fetchOpts?: Parameters<typeof fakeFetch>,
  storeResult = true,
) {
  const net = fakeFetch(...(fetchOpts ?? []));
  const db = fakeStore(booking, storeResult);
  const res = await quietly(() => createHandler({ fetch: net.fn, store: db.store })(req));
  return { res, text: await res.text(), calls: net.calls, stored: db.stored };
}

Deno.test('403 for a missing secret', async () => {
  const { res, calls } = await run(request({ secret: null }));
  assert(res.status === 403, `got ${res.status}`);
  assert(calls.length === 0, 'no provider call');
});

Deno.test('403 for a wrong secret of the same length', async () => {
  const { res, calls } = await run(request({ secret: 'test-cron-secreT' }));
  assert(res.status === 403, `got ${res.status}`);
  assert(calls.length === 0, 'no provider call');
});

Deno.test('405 for GET', async () => {
  const { res, calls } = await run(request({ method: 'GET' }));
  assert(res.status === 405, `got ${res.status}`);
  assert(calls.length === 0, 'no provider call');
});

Deno.test('400 for every body that is not exactly one UUID booking_id', async () => {
  const bodies = [
    'not json',
    '[]',
    'null',
    '{}',
    JSON.stringify({ booking_id: 'abc' }),
    JSON.stringify({ booking_id: 42 }),
    JSON.stringify({ booking_id: BOOKING_ID, extra: true }),
    JSON.stringify({ bookingId: BOOKING_ID }),
  ];
  for (const body of bodies) {
    const { res, calls } = await run(request({ body }));
    assert(res.status === 400, `${body}: got ${res.status}`);
    assert(calls.length === 0, `${body}: no provider call`);
  }
});

Deno.test('no provider call when the booking does not need a room', async () => {
  const cases: [string, BookingForRoom | null][] = [
    ['missing', null],
    ['cancelled', { ...ready, status: 'cancelled' }],
    ['completed', { ...ready, status: 'completed' }],
    ['no start', { ...ready, scheduled_start_utc: null }],
    ['no end', { ...ready, scheduled_end_utc: null }],
    ['has a room', { ...ready, daily_room_url: ROOM_URL }],
  ];
  for (const [name, booking] of cases) {
    const { res, text, calls, stored } = await run(request(), booking);
    assert(res.status === 200, `${name}: got ${res.status}`);
    assert(JSON.parse(text).status === 'skipped', `${name}: skipped`);
    assert(calls.length === 0, `${name}: no provider call`);
    assert(stored.length === 0, `${name}: nothing stored`);
  }
});

Deno.test('creates one room with the SEC-15 settings and stores its URL once', async () => {
  const { res, text, calls, stored } = await run(request());
  assert(res.status === 200, `got ${res.status}`);
  assert(JSON.parse(text).status === 'created', 'created');
  assert(calls.length === 1, 'one provider call');
  const [call] = calls;
  assert(call.method === 'POST', 'POST');
  assert(call.url === 'https://api.digitalsamba.com/api/v1/rooms', 'rooms endpoint');
  assert(call.auth === `Basic ${btoa('test-team:test-key')}`, 'basic auth from env');
  const sent = JSON.parse(call.body ?? '{}');
  assert(JSON.stringify(sent) === JSON.stringify(ROOM_SETTINGS), 'exact room settings');
  assert(sent.max_participants === 2, 'two participants');
  assert(sent.recordings_enabled === false, 'recording off');
  assert(sent.transcription_enabled === false, 'transcription off');
  assert(sent.restream_enabled === false, 'live streaming off');
  assert(!('friendly_url' in sent), 'the provider names the room');
  assert(stored.length === 1 && stored[0] === ROOM_URL, 'URL stored once');
  assert(!text.includes(ROOM_URL), 'the URL is not in the response');
});

Deno.test('a provider failure returns a fixed error and stores nothing', async () => {
  for (const fetchOpts of [
    [500, { message: 'secret detail' }],
    [200, { id: ROOM_ID }],
    [200, { id: ROOM_ID, room_url: 'https://evil.example/room' }],
    [200, { id: ROOM_ID, room_url: 'http://peerconnect.digitalsamba.com/room' }],
  ] as Parameters<typeof fakeFetch>[]) {
    const { res, text, stored } = await run(request(), ready, fetchOpts);
    assert(res.status === 502, `got ${res.status}`);
    assert(text === 'error', 'fixed message');
    assert(stored.length === 0, 'nothing stored');
  }
});

Deno.test('a race loser deletes its new room and reports exists', async () => {
  const { res, text, calls, stored } = await run(request(), ready, undefined, false);
  assert(res.status === 200, `got ${res.status}`);
  assert(JSON.parse(text).status === 'exists', 'exists');
  assert(stored.length === 0, 'nothing stored');
  assert(calls.length === 2, 'create then delete');
  assert(calls[1].method === 'DELETE', 'DELETE');
  assert(calls[1].url === `https://api.digitalsamba.com/api/v1/rooms/${ROOM_ID}`, 'deletes that room');
});

Deno.test('no log line carries the URL, the team id or the key', async () => {
  const lines: string[] = [];
  const { info, error } = console;
  console.info = (...args: unknown[]) => lines.push(args.join(' '));
  console.error = (...args: unknown[]) => lines.push(args.join(' '));
  try {
    for (const storeResult of [true, false]) {
      const net = fakeFetch();
      const db = fakeStore(ready, storeResult);
      await createHandler({ fetch: net.fn, store: db.store })(request());
    }
    const failing = fakeFetch(500, { message: 'x' });
    await createHandler({ fetch: failing.fn, store: fakeStore(ready).store })(request());
  } finally {
    console.info = info;
    console.error = error;
  }
  assert(lines.length > 0, 'events were logged');
  for (const line of lines) {
    assert(!/digitalsamba|test-team|test-key|test-cron-secret|Basic/.test(line), `leak: ${line}`);
  }
});
