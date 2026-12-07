import assert from 'node:assert/strict';
import test from 'node:test';

import { isSupportedTimeZone, sessionInZone } from './zoned-session';

const START = '2027-03-02T22:00:00Z';
const END = '2027-03-02T23:00:00Z';

test('a shared zone formats the session in that clock', () => {
  assert.deepEqual(sessionInZone(START, END, 'America/Chicago', 'en-US'), {
    when: 'Tuesday, Mar 2, 4:00 PM to 5:00 PM',
    timeZone: 'America/Chicago',
    isShared: true,
  });
});

test('a missing zone reads as UTC and says it is not shared', () => {
  assert.deepEqual(sessionInZone(START, END, null, 'en-US'), {
    when: 'Tuesday, Mar 2, 10:00 PM to 11:00 PM',
    timeZone: 'UTC',
    isShared: false,
  });
});

test('a zone Intl refuses is treated as missing instead of throwing', () => {
  assert.equal(isSupportedTimeZone('Europe/London'), true);
  assert.equal(isSupportedTimeZone('Factory'), false);
  assert.equal(sessionInZone(START, END, 'Factory', 'en-US').isShared, false);
});
