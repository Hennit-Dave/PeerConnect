import assert from 'node:assert/strict';
import test from 'node:test';

import { bookingSummaryLine } from './booking-summary-line';

const TIMES = {
  scheduledStartUtc: '2027-03-08T16:00:00.000Z',
  scheduledEndUtc: '2027-03-08T17:00:00.000Z',
};
const UNSCHEDULED = { scheduledStartUtc: null, scheduledEndUtc: null };

test('a scheduled booking reads as a session in the given zone', () => {
  assert.equal(
    bookingSummaryLine({ status: 'confirmed', ...TIMES }, 'Asia/Tokyo', 'en-US'),
    'Session: Tuesday, Mar 9, 1:00–2:00 AM (Japan Standard Time)',
  );
});

test('a booking that waits for a time has no line', () => {
  assert.equal(bookingSummaryLine({ status: 'confirmed', ...UNSCHEDULED }, 'Asia/Tokyo'), null);
});

test('a closed booking reads as closed, with or without times', () => {
  assert.equal(
    bookingSummaryLine({ status: 'cancelled', ...TIMES }, 'Asia/Tokyo'),
    'This booking was cancelled.',
  );
  assert.equal(
    bookingSummaryLine({ status: 'cancelled', ...UNSCHEDULED }, 'Asia/Tokyo'),
    'This booking was cancelled.',
  );
  assert.equal(
    bookingSummaryLine({ status: 'completed', ...TIMES }, 'Asia/Tokyo'),
    'This session is complete.',
  );
  assert.equal(
    bookingSummaryLine({ status: 'no_show', ...TIMES }, 'Asia/Tokyo'),
    'This session was marked as a no-show.',
  );
});
