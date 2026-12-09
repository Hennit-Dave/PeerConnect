import assert from 'node:assert/strict';
import test from 'node:test';

import { slotSummary } from './slot-summary';

test('open hours across more than one day', () => {
  assert.equal(
    slotSummary({ openHours: 6, bookedHours: 0, openDays: 2 }),
    '6 open hours across 2 days',
  );
});

test('one open hour on one day reads in the singular', () => {
  assert.equal(slotSummary({ openHours: 1, bookedHours: 0, openDays: 1 }), '1 open hour on 1 day');
});

test('several open hours on one day use "on"', () => {
  assert.equal(slotSummary({ openHours: 3, bookedHours: 0, openDays: 1 }), '3 open hours on 1 day');
});

test('booked hours are added after a dot, singular and plural', () => {
  assert.equal(
    slotSummary({ openHours: 6, bookedHours: 2, openDays: 2 }),
    '6 open hours across 2 days · 2 hours booked',
  );
  assert.equal(
    slotSummary({ openHours: 3, bookedHours: 1, openDays: 1 }),
    '3 open hours on 1 day · 1 hour booked',
  );
});

test('no open hours but some booked', () => {
  assert.equal(
    slotSummary({ openHours: 0, bookedHours: 2, openDays: 0 }),
    'No open hours · 2 hours booked',
  );
  assert.equal(
    slotSummary({ openHours: 0, bookedHours: 1, openDays: 0 }),
    'No open hours · 1 hour booked',
  );
});
