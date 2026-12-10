import assert from 'node:assert/strict';
import test from 'node:test';

import { parseRescheduleInput } from './schemas';

const bookingId = '00000000-0000-0000-0000-0000000000A1';
const newSlotId = '00000000-0000-0000-0000-0000000000b2';

test('two plain uuids pass, lower-cased', () => {
  assert.deepEqual(parseRescheduleInput({ bookingId, newSlotId }), {
    bookingId: bookingId.toLowerCase(),
    newSlotId,
  });
});

test('a malformed id on either side is refused before any call', () => {
  assert.equal(parseRescheduleInput({ bookingId: 'abc', newSlotId }), null);
  assert.equal(parseRescheduleInput({ bookingId, newSlotId: '' }), null);
  assert.equal(parseRescheduleInput({ bookingId, newSlotId: `${newSlotId} or 1=1` }), null);
});
