import assert from 'node:assert/strict';
import test from 'node:test';

import { toAvailabilityUserMessage } from './error-messages';

test('known database errors map to fixed sentences', () => {
  assert.equal(
    toAvailabilityUserMessage('invalid_timezone'),
    'Choose a valid time zone and save again.',
  );
  assert.equal(toAvailabilityUserMessage('invalid_ranges'), 'Check your hours and save again.');
  assert.equal(toAvailabilityUserMessage('not_allowed'), 'You cannot save availability right now.');
});

test('an unknown database error maps to the generic sentence', () => {
  assert.equal(
    toAvailabilityUserMessage('duplicate key value'),
    'Something went wrong. Please try again.',
  );
});
