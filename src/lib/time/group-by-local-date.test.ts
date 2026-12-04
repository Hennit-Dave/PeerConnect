import assert from 'node:assert/strict';
import test from 'node:test';

import { groupByLocalDate } from './group-by-local-date';

const slots = [
  {
    id: 'early',
    startUtc: '2027-03-08T14:00:00.000Z',
    endUtc: '2027-03-08T15:00:00.000Z',
    isBooked: false,
  },
  {
    id: 'next-day',
    startUtc: '2027-03-08T16:00:00.000Z',
    endUtc: '2027-03-08T17:00:00.000Z',
    isBooked: true,
  },
];

test('slots group by the browser zone calendar day', () => {
  const groups = groupByLocalDate(slots, 'Asia/Tokyo');
  assert.deepEqual(
    groups.map((group) => group.key),
    ['2027-03-08', '2027-03-09'],
  );
  assert.equal(groups[1]?.items[0]?.isBooked, true);
});
