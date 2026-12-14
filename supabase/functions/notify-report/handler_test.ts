// Run: deno test --allow-env supabase/functions/notify-report/
// Every Slack call is stubbed. The env values below are fakes for the test only.
import { createHandler } from './handler.ts';

const WEBHOOK_URL = 'https://slack.invalid/services/canary-webhook-path';
const REPORT_ID = '6f1c2b1e-3d4a-4b5c-8d9e-0a1b2c3d4e5f';
const REPORTER_ID = '11111111-2222-4333-8444-555555555555';
const REPORTED_ID = '66666666-7777-4888-9999-aaaaaaaaaaaa';
const BOOKING_ID = '9a8b7c6d-5e4f-4a3b-9c2d-1e0f9a8b7c6d';
const REASON = 'canary reason text';

Deno.env.set('CRON_SECRET', 'test-cron-secret');

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

const validBody = {
  report_id: REPORT_ID,
  reporter_id: REPORTER_ID,
  reported_user_id: REPORTED_ID,
  booking_id: BOOKING_ID as string | null,
};

function request(opts: { secret?: string | null; method?: string; body?: string } = {}) {
  const headers = new Headers({ 'Content-Type': 'application/json' });
  const secret = opts.secret === undefined ? 'test-cron-secret' : opts.secret;
  if (secret !== null) headers.set('x-cron-secret', secret);
  const method = opts.method ?? 'POST';
  return new Request('http://local/functions/v1/notify-report', {
    method,
    headers,
    body: method === 'GET' ? undefined : (opts.body ?? JSON.stringify(validBody)),
  });
}

type Call = { url: string; method?: string; body: string; redirect?: string };
type Answer = (init?: RequestInit) => Promise<Response>;

const slackOk: Answer = () => Promise.resolve(new Response('ok'));

/** Runs the handler with a stubbed Slack, and keeps every call and log line. */
async function run(
  req: Request,
  { answer = slackOk, webhookUrl = WEBHOOK_URL as string | null, timeoutMs = 1000 } = {},
) {
  const calls: Call[] = [];
  const logs: string[] = [];
  const fakeFetch = (input: string | URL | Request, init?: RequestInit) => {
    calls.push({
      url: String(input),
      method: init?.method,
      body: String(init?.body),
      redirect: init?.redirect,
    });
    return answer(init);
  };

  if (webhookUrl === null) Deno.env.delete('REPORT_SLACK_WEBHOOK_URL');
  else Deno.env.set('REPORT_SLACK_WEBHOOK_URL', webhookUrl);
  const { info, warn, error } = console;
  const keep = (...args: unknown[]) => void logs.push(args.map(String).join(' '));
  console.info = keep;
  console.warn = keep;
  console.error = keep;
  try {
    const res = await createHandler({ fetch: fakeFetch as typeof fetch, timeoutMs })(req);
    const text = await res.text();
    for (const line of [...logs, text]) {
      assert(!/canary|slack\.invalid|test-cron-secret/.test(line), `leak: ${line}`);
    }
    return { status: res.status, text, calls, logs };
  } finally {
    console.info = info;
    console.warn = warn;
    console.error = error;
  }
}

Deno.test('403 for a missing secret, before the body is read', async () => {
  const req = request({ secret: null });
  const { status, calls } = await run(req);
  assert(status === 403, `got ${status}`);
  assert(calls.length === 0, 'no Slack call');
  assert(!req.bodyUsed, 'body not read');
});

Deno.test('403 for a wrong secret of the same length, before the body is read', async () => {
  const req = request({ secret: 'test-cron-secreT' });
  const { status, calls } = await run(req);
  assert(status === 403, `got ${status}`);
  assert(calls.length === 0, 'no Slack call');
  assert(!req.bodyUsed, 'body not read');
});

Deno.test('405 for GET', async () => {
  const { status, calls } = await run(request({ method: 'GET' }));
  assert(status === 405, `got ${status}`);
  assert(calls.length === 0, 'no Slack call');
});

Deno.test('400 for every body that is not exactly the four ids', async () => {
  const { booking_id: _booking, ...withoutBooking } = validBody;
  const bodies = [
    'not json',
    '[]',
    'null',
    '{}',
    JSON.stringify(withoutBooking),
    JSON.stringify({ ...validBody, report_id: 'abc' }),
    JSON.stringify({ ...validBody, reporter_id: null }),
    JSON.stringify({ ...validBody, reported_user_id: 42 }),
    JSON.stringify({ ...validBody, booking_id: 'none' }),
    JSON.stringify({ ...validBody, reason: REASON }),
  ];
  for (const body of bodies) {
    const { status, text, calls } = await run(request({ body }));
    assert(status === 400, `${body}: got ${status}`);
    assert(text === 'bad request', `${body}: fixed message`);
    assert(calls.length === 0, `${body}: no Slack call`);
  }
});

Deno.test('500 and no call when the webhook URL is not set', async () => {
  const { status, text, calls, logs } = await run(request(), { webhookUrl: null });
  assert(status === 500, `got ${status}`);
  assert(text === 'error', 'fixed message');
  assert(calls.length === 0, 'no Slack call');
  assert(logs.join() === `notify_report_not_configured ${REPORT_ID}`, 'one fixed log line');
});

Deno.test('sends one message with the four ids and nothing else', async () => {
  const { status, text, calls } = await run(request());
  assert(status === 200, `got ${status}`);
  assert(JSON.parse(text).status === 'sent', 'sent');
  assert(calls.length === 1, 'one Slack call');
  const [call] = calls;
  assert(call.url === WEBHOOK_URL, 'goes to the webhook');
  assert(call.method === 'POST', 'POST');
  assert(call.redirect === 'error', 'never follows a redirect');
  const sent = JSON.parse(call.body);
  assert(Object.keys(sent).join() === 'text', 'only a text field');
  assert(
    sent.text ===
      [
        'New PeerConnect report',
        `Report: ${REPORT_ID}`,
        `Reporter: ${REPORTER_ID}`,
        `Reported user: ${REPORTED_ID}`,
        `Booking: ${BOOKING_ID}`,
      ].join('\n'),
    'exact text',
  );
  assert(!call.body.includes(REASON) && !call.body.includes(WEBHOOK_URL), 'no reason, no URL');
});

Deno.test('says "none" for a report made from a profile', async () => {
  const body = JSON.stringify({ ...validBody, booking_id: null });
  const { status, calls } = await run(request({ body }));
  assert(status === 200, `got ${status}`);
  assert(JSON.parse(calls[0].body).text.endsWith('Booking: none'), 'booking none');
});

Deno.test('a Slack refusal returns a fixed error, once, and never echoes the answer', async () => {
  const { status, text, calls, logs } = await run(request(), {
    answer: () => Promise.resolve(new Response('canary: no_service', { status: 404 })),
  });
  assert(status === 502, `got ${status}`);
  assert(text === 'error', 'fixed message');
  assert(calls.length === 1, 'no retry');
  assert(logs.join() === `notify_report_slack_failed ${REPORT_ID}`, 'one fixed log line');
});

Deno.test('a network error that quotes the URL is not echoed', async () => {
  const { status, text } = await run(request(), {
    answer: () => Promise.reject(new TypeError(`error sending request for url (${WEBHOOK_URL})`)),
  });
  assert(status === 502, `got ${status}`);
  assert(text === 'error', 'fixed message');
});

Deno.test('gives up on a Slack that never answers', async () => {
  const { status, text, logs } = await run(request(), {
    timeoutMs: 20,
    answer: (init) =>
      new Promise((_resolve, reject) => {
        // Keeps the event loop alive: the abort timer alone does not.
        const hanging = setTimeout(() => reject(new Error('the timeout never fired')), 2000);
        init?.signal?.addEventListener('abort', () => {
          clearTimeout(hanging);
          reject(init.signal?.reason);
        });
      }),
  });
  assert(status === 502, `got ${status}`);
  assert(text === 'error', 'fixed message');
  assert(logs.join() === `notify_report_slack_failed ${REPORT_ID}`, 'one fixed log line');
});
