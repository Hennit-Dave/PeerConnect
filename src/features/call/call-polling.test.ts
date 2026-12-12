import assert from 'node:assert/strict';
import test from 'node:test';

import {
  CALL_FAR_POLL_MS,
  CALL_NEAR_OPEN_MS,
  CALL_POLL_MS,
  CALL_PREPARING_LIMIT_MS,
  hasPreparingTimedOut,
  nextCallPollMs,
  type TimedCallAccess,
  withPreparingClock,
} from './call-polling';
import type { CallAccess, CallState } from './schemas';

const access = (state: CallState): CallAccess => ({
  state,
  opensAtUtc: state === 'waiting_for_time' ? null : '2026-12-10T14:50:00Z',
  startsAtUtc: state === 'waiting_for_time' ? null : '2026-12-10T15:00:00Z',
  endsAtUtc: state === 'waiting_for_time' ? null : '2026-12-10T16:00:00Z',
  roomUrl: state === 'ready' ? 'https://peerconnect.digitalsamba.com/r' : null,
});

const timed = (state: CallState, preparingSinceMs: number | null, fetchedAtMs = 0) => ({
  ...access(state),
  preparingSinceMs,
  fetchedAtMs,
});

test('the preparing clock starts on the first preparing answer and carries over', () => {
  const first = withPreparingClock(access('preparing'), undefined, 1_000);
  assert.equal(first.preparingSinceMs, 1_000);
  const second = withPreparingClock(access('preparing'), first, 16_000);
  assert.equal(second.preparingSinceMs, 1_000);
  assert.equal(second.fetchedAtMs, 16_000);
});

test('any other state clears the preparing clock', () => {
  const previous = timed('preparing', 1_000);
  assert.equal(withPreparingClock(access('ready'), previous, 20_000).preparingSinceMs, null);
});

test('preparing polls every 15 s until 2 minutes, then stops for Try again', () => {
  const justStarted = timed('preparing', 0, CALL_PREPARING_LIMIT_MS - 1);
  assert.equal(hasPreparingTimedOut(justStarted), false);
  assert.equal(nextCallPollMs(justStarted, null), CALL_POLL_MS);

  const tooLong = timed('preparing', 0, CALL_PREPARING_LIMIT_MS);
  assert.equal(hasPreparingTimedOut(tooLong), true);
  assert.equal(nextCallPollMs(tooLong, null), false);
});

test('Try again clears the clock, so polling resumes', () => {
  const cleared: TimedCallAccess = {
    ...timed('preparing', 0, CALL_PREPARING_LIMIT_MS),
    preparingSinceMs: null,
  };
  assert.equal(hasPreparingTimedOut(cleared), false);
  assert.equal(nextCallPollMs(cleared, null), CALL_POLL_MS);
});

test('too_early polls every 15 s when near the opening, and less often far out', () => {
  const early = timed('too_early', null);
  assert.equal(nextCallPollMs(early, CALL_NEAR_OPEN_MS), CALL_POLL_MS);
  assert.equal(nextCallPollMs(early, 60_000), CALL_POLL_MS);
  assert.equal(nextCallPollMs(early, CALL_NEAR_OPEN_MS + 60_000), 60_000);
  assert.equal(nextCallPollMs(early, 3 * 60 * 60_000), CALL_FAR_POLL_MS);
  assert.equal(nextCallPollMs(early, Number.NaN), CALL_POLL_MS);
});

test('ready, ended, waiting for a time and no answer never poll', () => {
  assert.equal(nextCallPollMs(timed('ready', null), 0), false);
  assert.equal(nextCallPollMs(timed('ended', null), 0), false);
  assert.equal(nextCallPollMs(timed('waiting_for_time', null), null), false);
  assert.equal(nextCallPollMs(undefined, null), false);
});
