import assert from 'node:assert/strict';
import test from 'node:test';

import { groupSlotRunsByLocalDate, mergeSlotRuns } from './merge-slot-runs';

function slot(id: string, start: string, end: string, isBooked = false) {
  return { id, startUtc: start, endUtc: end, isBooked };
}

test('an empty list gives no runs', () => {
  assert.deepEqual(mergeSlotRuns([]), []);
});

test('a single slot is a run of one', () => {
  assert.deepEqual(mergeSlotRuns([slot('a', '2027-03-08T14:00:00Z', '2027-03-08T15:00:00Z')]), [
    {
      key: 'a',
      startUtc: '2027-03-08T14:00:00Z',
      endUtc: '2027-03-08T15:00:00Z',
      isBooked: false,
      slotCount: 1,
    },
  ]);
});

test('three back-to-back slots become one run', () => {
  const runs = mergeSlotRuns([
    slot('a', '2027-03-08T14:00:00Z', '2027-03-08T15:00:00Z'),
    slot('b', '2027-03-08T15:00:00Z', '2027-03-08T16:00:00Z'),
    slot('c', '2027-03-08T16:00:00Z', '2027-03-08T17:00:00Z'),
  ]);
  assert.equal(runs.length, 1);
  assert.equal(runs[0]?.startUtc, '2027-03-08T14:00:00Z');
  assert.equal(runs[0]?.endUtc, '2027-03-08T17:00:00Z');
  assert.equal(runs[0]?.slotCount, 3);
});

test('a gap splits a run', () => {
  const runs = mergeSlotRuns([
    slot('a', '2027-03-08T14:00:00Z', '2027-03-08T15:00:00Z'),
    slot('b', '2027-03-08T16:00:00Z', '2027-03-08T17:00:00Z'),
  ]);
  assert.deepEqual(
    runs.map((run) => run.key),
    ['a', 'b'],
  );
});

test('a booked slot never merges with an open one next to it', () => {
  const runs = mergeSlotRuns([
    slot('a', '2027-03-08T14:00:00Z', '2027-03-08T15:00:00Z'),
    slot('b', '2027-03-08T15:00:00Z', '2027-03-08T16:00:00Z', true),
    slot('c', '2027-03-08T16:00:00Z', '2027-03-08T17:00:00Z', true),
    slot('d', '2027-03-08T17:00:00Z', '2027-03-08T18:00:00Z'),
  ]);
  assert.deepEqual(
    runs.map((run) => [run.key, run.isBooked, run.slotCount]),
    [
      ['a', false, 1],
      ['b', true, 2],
      ['d', false, 1],
    ],
  );
});

test('the same instant written two ways still joins, and input order does not matter', () => {
  const runs = mergeSlotRuns([
    slot('b', '2027-03-08T15:00:00+00:00', '2027-03-08T16:00:00+00:00'),
    slot('a', '2027-03-08T14:00:00Z', '2027-03-08T15:00:00Z'),
  ]);
  assert.equal(runs.length, 1);
  assert.equal(runs[0]?.key, 'a');
});

test('a run across midnight in a non-UTC zone splits at the local day', () => {
  // 22:00 to 02:00 in New York (UTC-5 in March before DST) is four back-to-back slots.
  const slots = [
    slot('a', '2027-03-04T03:00:00Z', '2027-03-04T04:00:00Z'),
    slot('b', '2027-03-04T04:00:00Z', '2027-03-04T05:00:00Z'),
    slot('c', '2027-03-04T05:00:00Z', '2027-03-04T06:00:00Z'),
    slot('d', '2027-03-04T06:00:00Z', '2027-03-04T07:00:00Z'),
  ];
  assert.equal(mergeSlotRuns(slots).length, 1);

  const days = groupSlotRunsByLocalDate(slots, 'America/New_York');
  assert.deepEqual(
    days.map((day) => [day.key, day.items.map((run) => [run.key, run.slotCount])]),
    [
      ['2027-03-03', [['a', 2]]],
      ['2027-03-04', [['c', 2]]],
    ],
  );
});
