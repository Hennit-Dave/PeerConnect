import assert from 'node:assert/strict';
import test from 'node:test';

import { calendarDateKey, dateFromCalendarKey, isWithinUtcRanges } from './calendar';
import { localDateKey } from './format';

test('a calendar key survives the trip through a picker date', () => {
  const date = dateFromCalendarKey('2027-03-08');
  assert.ok(date);
  assert.equal(calendarDateKey(date), '2027-03-08');
  assert.equal(dateFromCalendarKey('8 March'), undefined);
});

test('a picker date and an instant in the machine zone give the same key', () => {
  const noon = new Date(2027, 2, 8, 12, 0);
  assert.equal(calendarDateKey(noon), localDateKey(noon.toISOString()));
});

test('a slot matches only when it sits wholly inside a preferred range', () => {
  const ranges = [{ start_utc: '2027-03-08T14:00:00Z', end_utc: '2027-03-08T16:00:00Z' }];
  const within = (start: string, end: string) => isWithinUtcRanges(start, end, ranges);

  assert.equal(within('2027-03-08T14:00:00+00:00', '2027-03-08T15:00:00+00:00'), true);
  assert.equal(within('2027-03-08T15:00:00Z', '2027-03-08T16:00:00Z'), true);
  assert.equal(within('2027-03-08T15:30:00Z', '2027-03-08T16:30:00Z'), false);
  assert.equal(within('2027-03-08T13:00:00Z', '2027-03-08T14:00:00Z'), false);
  assert.equal(isWithinUtcRanges('2027-03-08T14:00:00Z', '2027-03-08T15:00:00Z', []), false);
});
