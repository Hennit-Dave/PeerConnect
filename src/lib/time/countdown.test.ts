import assert from 'node:assert/strict';
import test from 'node:test';

import { formatTimeUntil, msUntilUtc, toEpochMs } from './countdown';

const now = Date.parse('2026-12-10T14:00:00Z');

test('msUntilUtc counts down to the instant and goes negative after it', () => {
  assert.equal(msUntilUtc('2026-12-10T14:10:00Z', now), 600_000);
  assert.equal(msUntilUtc('2026-12-10T13:59:59Z', now), -1_000);
  assert.ok(Number.isNaN(msUntilUtc('not a time', now)));
});

test('toEpochMs sorts a bad value as the oldest', () => {
  assert.equal(toEpochMs('2026-12-10T14:00:00+00:00'), now);
  assert.equal(toEpochMs('not a time'), 0);
});

test('formatTimeUntil rounds up so it never says a moment early', () => {
  assert.equal(formatTimeUntil('2026-12-10T14:00:01Z', now, 'en'), 'in 1 minute');
  assert.equal(formatTimeUntil('2026-12-10T14:04:30Z', now, 'en'), 'in 5 minutes');
  assert.equal(formatTimeUntil('2026-12-10T15:00:00Z', now, 'en'), 'in 1 hour');
  assert.equal(formatTimeUntil('2026-12-10T15:00:01Z', now, 'en'), 'in 2 hours');
  assert.equal(formatTimeUntil('2026-12-12T14:00:00Z', now, 'en'), 'in 2 days');
});

test('formatTimeUntil says now once the moment has come, and nothing for a bad value', () => {
  assert.equal(formatTimeUntil('2026-12-10T14:00:00Z', now, 'en'), 'now');
  assert.equal(formatTimeUntil('nope', now, 'en'), '');
});
