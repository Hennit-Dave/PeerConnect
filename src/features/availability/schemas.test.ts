import assert from 'node:assert/strict';
import test from 'node:test';

import {
  END_BEFORE_START_ERROR,
  RANGE_OVERLAP_ERROR,
  RANGE_TOO_SHORT_ERROR,
  TIME_FORMAT_ERROR,
  TIME_STEP_ERROR,
  TIME_ZONE_ERROR,
  TOO_MANY_PER_DAY_ERROR,
  TOO_MANY_RANGES_ERROR,
  validateAvailability,
  type DayInput,
} from './schemas';

function day(dayOfWeek: number, ranges: { start: string; end: string }[], isOn = true): DayInput {
  return { dayOfWeek, isOn, ranges };
}

test('a 60-minute range is accepted and a shorter one is rejected', () => {
  const ok = validateAvailability('America/Chicago', [day(2, [{ start: '14:00', end: '15:00' }])]);
  assert.equal(ok.ok, true);
  if (ok.ok) {
    assert.deepEqual(ok.ranges, [{ day_of_week: 2, start: '14:00', end: '15:00' }]);
  }

  const short = validateAvailability('America/Chicago', [
    day(2, [{ start: '14:00', end: '14:45' }]),
  ]);
  assert.equal(short.ok, false);
  if (!short.ok) assert.equal(short.fieldErrors[0]?.message, RANGE_TOO_SHORT_ERROR);
});

test('times must be HH:MM in 15-minute steps and end after start', () => {
  const format = validateAvailability('UTC', [day(1, [{ start: '14:00', end: '2pm' }])]);
  assert.equal(format.ok, false);
  if (!format.ok) assert.equal(format.fieldErrors[0]?.message, TIME_FORMAT_ERROR);

  const step = validateAvailability('UTC', [day(1, [{ start: '14:10', end: '15:10' }])]);
  assert.equal(step.ok, false);
  if (!step.ok) assert.equal(step.fieldErrors[0]?.message, TIME_STEP_ERROR);

  const order = validateAvailability('UTC', [day(1, [{ start: '15:00', end: '14:00' }])]);
  assert.equal(order.ok, false);
  if (!order.ok) assert.equal(order.fieldErrors[0]?.message, END_BEFORE_START_ERROR);
});

test('ranges on one day cannot overlap or touch, and off days are ignored', () => {
  const overlap = validateAvailability('UTC', [
    day(1, [
      { start: '14:00', end: '16:00' },
      { start: '15:00', end: '17:00' },
    ]),
  ]);
  assert.equal(overlap.ok, false);
  if (!overlap.ok) assert.equal(overlap.fieldErrors[0]?.message, RANGE_OVERLAP_ERROR);

  const touch = validateAvailability('UTC', [
    day(1, [
      { start: '14:00', end: '15:00' },
      { start: '15:00', end: '16:00' },
    ]),
  ]);
  assert.equal(touch.ok, false);
  if (!touch.ok) assert.equal(touch.fieldErrors[0]?.message, RANGE_OVERLAP_ERROR);

  const off = validateAvailability('UTC', [day(1, [{ start: '14:00', end: '14:15' }], false)]);
  assert.equal(off.ok, true);
  if (off.ok) assert.deepEqual(off.ranges, []);
});

test('three ranges on a day are the last accepted count', () => {
  const four = validateAvailability('UTC', [
    day(1, [
      { start: '08:00', end: '09:00' },
      { start: '10:00', end: '11:00' },
      { start: '12:00', end: '13:00' },
      { start: '14:00', end: '15:00' },
    ]),
  ]);
  assert.equal(four.ok, false);
  if (!four.ok) assert.equal(four.formError, TOO_MANY_PER_DAY_ERROR);
});

test('twenty-one ranges are accepted and twenty-two are rejected', () => {
  const hours = [
    { start: '08:00', end: '09:00' },
    { start: '10:00', end: '11:00' },
    { start: '12:00', end: '13:00' },
  ];
  const twentyOne = validateAvailability(
    'UTC',
    [0, 1, 2, 3, 4, 5, 6].map((dayOfWeek) => day(dayOfWeek, hours)),
  );
  assert.equal(twentyOne.ok, true);

  const twentyTwo = validateAvailability('UTC', [
    day(0, [...hours, { start: '14:00', end: '15:00' }]),
    ...[1, 2, 3, 4, 5, 6].map((dayOfWeek) => day(dayOfWeek, hours)),
  ]);
  assert.equal(twentyTwo.ok, false);
  if (!twentyTwo.ok) assert.equal(twentyTwo.formError, TOO_MANY_RANGES_ERROR);
});

test('a blank time zone is rejected', () => {
  const result = validateAvailability('   ', []);
  assert.equal(result.ok, false);
  if (!result.ok) assert.equal(result.formError, TIME_ZONE_ERROR);
});
