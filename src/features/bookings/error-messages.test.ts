import assert from 'node:assert/strict';
import test from 'node:test';

import {
  BOOKING_GENERIC_MESSAGE,
  CANCEL_NOT_ALLOWED_MESSAGE,
  CANCEL_WRONG_STATE_MESSAGE,
  BOOKING_CHANGED_MESSAGE,
  RESCHEDULE_LIMIT_ERROR_MESSAGE,
  RESCHEDULE_NOT_ALLOWED_MESSAGE,
  RESCHEDULE_TOO_LATE_MESSAGE,
  SLOT_TAKEN_MESSAGE,
  toBookSlotError,
  toCancelBookingError,
  toRescheduleBookingError,
} from './error-messages';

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

test('each cancel refusal gets its own sentence', () => {
  assert.equal(toCancelBookingError('not_allowed').message, CANCEL_NOT_ALLOWED_MESSAGE);
  assert.equal(toCancelBookingError('wrong_state').message, CANCEL_WRONG_STATE_MESSAGE);
});

test('an unknown cancel error shows the generic sentence and no raw text', () => {
  const error = toCancelBookingError('permission denied for table bookings');
  assert.equal(error.kind, 'failed');
  assert.equal(error.message, BOOKING_GENERIC_MESSAGE);
});

test('each reschedule refusal gets its own kind and sentence', () => {
  const cases = [
    ['slot_unavailable', 'slot_taken', SLOT_TAKEN_MESSAGE],
    ['too_late', 'too_late', RESCHEDULE_TOO_LATE_MESSAGE],
    ['reschedule_limit', 'limit_reached', RESCHEDULE_LIMIT_ERROR_MESSAGE],
    ['wrong_state', 'booking_changed', BOOKING_CHANGED_MESSAGE],
    ['not_allowed', 'not_allowed', RESCHEDULE_NOT_ALLOWED_MESSAGE],
  ] as const;
  for (const [raw, kind, message] of cases) {
    const error = toRescheduleBookingError(raw);
    assert.equal(error.kind, kind);
    assert.equal(error.message, message);
  }
});

test('an unknown reschedule error shows the generic sentence and no raw text', () => {
  const error = toRescheduleBookingError('function public.reschedule_booking does not exist');
  assert.equal(error.kind, 'failed');
  assert.equal(error.message, BOOKING_GENERIC_MESSAGE);
});

test('no reschedule sentence says verified (N-03)', () => {
  for (const raw of [
    'slot_unavailable',
    'too_late',
    'reschedule_limit',
    'wrong_state',
    'not_allowed',
    '',
  ]) {
    assert.doesNotMatch(toRescheduleBookingError(raw).message, /verified/i);
  }
});
