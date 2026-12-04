import assert from 'node:assert/strict';
import test from 'node:test';

import { WEEKDAYS } from './weekday';

test('Sunday is 0 and the editor lists Monday first', () => {
  assert.deepEqual(
    WEEKDAYS.map((day) => day.dayOfWeek),
    [1, 2, 3, 4, 5, 6, 0],
  );
  assert.equal(WEEKDAYS[0]?.label, 'Monday');
  assert.equal(WEEKDAYS[6]?.label, 'Sunday');
  assert.equal(new Date('2027-03-14T12:00:00.000Z').getUTCDay(), 0);
});
