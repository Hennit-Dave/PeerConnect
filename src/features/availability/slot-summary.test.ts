import assert from 'node:assert/strict';
import test from 'node:test';

import { slotSummary } from './slot-summary';

const open = { isBooked: false };
const booked = { isBooked: true };

test('counts open slots and leaves out booked when there are none', () => {
  assert.equal(slotSummary([open, open, open]), '3 open slots');
});

test('reads one open slot in the singular', () => {
  assert.equal(slotSummary([open]), '1 open slot');
});

test('adds the booked count after a dot', () => {
  assert.equal(slotSummary([open, booked, open, booked]), '2 open slots · 2 booked');
  assert.equal(slotSummary([open, booked]), '1 open slot · 1 booked');
});

test('reads zero open slots when every slot is booked', () => {
  assert.equal(slotSummary([booked, booked]), '0 open slots · 2 booked');
});
