import assert from 'node:assert/strict';
import test from 'node:test';

import { rangeFieldLabel } from './range-label';

test('a day with one range keeps the plain field names', () => {
  assert.equal(rangeFieldLabel('Tuesday', 'start', 0, 1), 'Tuesday start');
  assert.equal(rangeFieldLabel('Tuesday', 'end', 0, 1), 'Tuesday end');
});

test('a day with several ranges gives every field its own name', () => {
  const names = [0, 1, 2].flatMap((index) => [
    rangeFieldLabel('Tuesday', 'start', index, 3),
    rangeFieldLabel('Tuesday', 'end', index, 3),
  ]);

  assert.deepEqual(names.slice(0, 2), ['Tuesday start, range 1', 'Tuesday end, range 1']);
  assert.equal(new Set(names).size, 6);
});
