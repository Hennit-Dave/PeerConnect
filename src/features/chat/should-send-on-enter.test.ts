import assert from 'node:assert/strict';
import test from 'node:test';

import { shouldSendOnEnter } from './should-send-on-enter';

// Every combination, with the expected answer written out: [key, shift, composing, coarse, sends].
const CASES: [string, boolean, boolean, boolean, boolean][] = [
  ['Enter', false, false, false, true],
  ['Enter', false, false, true, false],
  ['Enter', false, true, false, false],
  ['Enter', false, true, true, false],
  ['Enter', true, false, false, false],
  ['Enter', true, false, true, false],
  ['Enter', true, true, false, false],
  ['Enter', true, true, true, false],
  ['a', false, false, false, false],
  ['a', false, false, true, false],
  ['a', false, true, false, false],
  ['a', false, true, true, false],
  ['a', true, false, false, false],
  ['a', true, false, true, false],
  ['a', true, true, false, false],
  ['a', true, true, true, false],
];

for (const [key, shiftKey, isComposing, hasCoarsePointer, expected] of CASES) {
  const name = `key=${key} shift=${shiftKey} composing=${isComposing} coarse=${hasCoarsePointer}`;

  test(`${expected ? 'sends' : 'does not send'} on ${name}`, () => {
    assert.equal(shouldSendOnEnter({ key, shiftKey, isComposing, hasCoarsePointer }), expected);
  });
}
