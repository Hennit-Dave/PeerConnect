import assert from 'node:assert/strict';
import test from 'node:test';

import { BOOKING_GENERIC_MESSAGE, SLOT_TAKEN_MESSAGE, toBookSlotError } from './error-messages';

test('a taken slot gets its own sentence', () => {
  const error = toBookSlotError('slot_unavailable');
  assert.equal(error.kind, 'slot_taken');
  assert.equal(error.message, SLOT_TAKEN_MESSAGE);
});

test('a changed booking is marked so the screen reads it again', () => {
  assert.equal(toBookSlotError('wrong_state').kind, 'booking_changed');
});

test('not_allowed and unknown errors share the generic sentence and show no raw text', () => {
  for (const raw of ['not_allowed', 'relation "bookings" does not exist', '']) {
    const error = toBookSlotError(raw);
    assert.equal(error.kind, 'failed');
    assert.equal(error.message, BOOKING_GENERIC_MESSAGE);
  }
});
