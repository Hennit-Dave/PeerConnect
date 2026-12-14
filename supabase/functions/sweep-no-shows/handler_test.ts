// Run: deno test --allow-env supabase/functions/sweep-no-shows/
// The database call is stubbed. The secret below is a fake for the test only.
import { createHandler, type SweepResult } from './handler.ts';

const SECRET = 'canary-cron-secret';

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

function request({ secret = SECRET as string | null, method = 'POST' } = {}) {
  const headers = new Headers();
  if (secret !== null) headers.set('x-cron-secret', secret);
  return new Request('http://local/functions/v1/sweep-no-shows', { method, headers });
}

const answers = (result: SweepResult) => () => Promise.resolve(result);

/** Runs the handler with a stubbed database, and keeps the number of calls and every log line. */
async function run(
  req: Request,
  sweep: () => Promise<SweepResult> = answers({ data: 3, error: null }),
  envSecret: string | null = SECRET,
) {
  let calls = 0;
  const logs: string[] = [];
  if (envSecret === null) Deno.env.delete('CRON_SECRET');
  else Deno.env.set('CRON_SECRET', envSecret);
  const { error } = console;
  console.error = (...args: unknown[]) => void logs.push(args.map(String).join(' '));
  try {
    const counted = () => {
      calls += 1;
      return sweep();
    };
    const res = await createHandler({ sweep: counted })(req);
    const text = await res.text();
    for (const line of [...logs, text]) assert(!line.includes('canary'), `leak: ${line}`);
    return { status: res.status, text, calls, logs };
  } finally {
    console.error = error;
  }
}

Deno.test('403 for a missing secret, and nothing is swept', async () => {
  const { status, text, calls } = await run(request({ secret: null }));
  assert(status === 403 && text === 'forbidden', `got ${status} ${text}`);
  assert(calls === 0, 'no database call');
});

Deno.test('403 for a wrong secret of the same length, and nothing is swept', async () => {
  const { status, text, calls } = await run(request({ secret: 'canary-cron-secreT' }));
  assert(status === 403 && text === 'forbidden', `got ${status} ${text}`);
  assert(calls === 0, 'no database call');
});

Deno.test('500 and no sweep when the secret is not configured, even with none sent', async () => {
  const { status, text, calls } = await run(request({ secret: null }), undefined, null);
  assert(status === 500 && text === 'error', `got ${status} ${text}`);
  assert(calls === 0, 'no database call');
});

Deno.test('405 for any method but POST', async () => {
  for (const method of ['GET', 'PUT', 'DELETE']) {
    const { status, calls } = await run(request({ method }));
    assert(status === 405, `${method}: got ${status}`);
    assert(calls === 0, `${method}: no database call`);
  }
});

Deno.test('a database error returns a fixed message and logs only its code', async () => {
  const error = { code: '42501', message: 'canary permission denied for bookings' };
  const { status, text, calls, logs } = await run(request(), answers({ data: null, error }));
  assert(status === 500 && text === 'error', `got ${status} ${text}`);
  assert(calls === 1, 'no retry');
  assert(logs.join() === 'sweep_no_shows_failed 42501', 'one fixed log line');
});

Deno.test('a result that is not a number is an error', async () => {
  for (const data of [null, '3', [3], { swept: 3 }]) {
    const { status, text, logs } = await run(request(), answers({ data, error: null }));
    assert(status === 500 && text === 'error', `got ${status} ${text}`);
    assert(logs.join() === 'sweep_no_shows_failed bad_result', 'one fixed log line');
  }
});

Deno.test('a thrown error is not echoed', async () => {
  const { status, text, logs } = await run(request(), () =>
    Promise.reject(new Error('canary: connection refused')),
  );
  assert(status === 500 && text === 'error', `got ${status} ${text}`);
  assert(logs.join() === 'sweep_no_shows_failed unexpected', 'one fixed log line');
});

Deno.test('success returns the number of bookings swept, zero included', async () => {
  for (const data of [3, 0]) {
    const { status, text, calls, logs } = await run(request(), answers({ data, error: null }));
    assert(status === 200, `got ${status}`);
    assert(text === JSON.stringify({ swept: data }), `got ${text}`);
    assert(calls === 1, 'one database call');
    assert(logs.length === 0, 'nothing logged');
  }
});
