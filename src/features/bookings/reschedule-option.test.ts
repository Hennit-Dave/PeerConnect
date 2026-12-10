import assert from 'node:assert/strict';
import test from 'node:test';

import { rescheduledNotice, rescheduleOption, reschedulesLeftLabel } from './reschedule-option';

const scheduled = {
  status: 'confirmed' as const,
  scheduledStartUtc: '2026-12-20T15:00:00Z',
  hasStarted: false,
  rescheduleCount: 0,
  isRescheduleWindowOpen: true,
};

test('a confirmed, scheduled booking before the cut-off offers Reschedule', () => {
  assert.equal(rescheduleOption(scheduled), 'available');
  assert.equal(rescheduleOption({ ...scheduled, rescheduleCount: 1 }), 'available');
});

test('the second reschedule replaces the button with the limit message', () => {
  assert.equal(rescheduleOption({ ...scheduled, rescheduleCount: 2 }), 'limit_reached');
});

test('inside the last hour the button is replaced by the closed note', () => {
  assert.equal(rescheduleOption({ ...scheduled, isRescheduleWindowOpen: false }), 'closed');
});

test('a booking waiting for a time, started or closed shows nothing', () => {
  assert.equal(rescheduleOption({ ...scheduled, scheduledStartUtc: null }), 'hidden');
  assert.equal(rescheduleOption({ ...scheduled, hasStarted: true }), 'hidden');
  assert.equal(rescheduleOption({ ...scheduled, status: 'cancelled' }), 'hidden');
  assert.equal(rescheduleOption({ ...scheduled, status: 'completed' }), 'hidden');
});

test('the limit message wins over the closed note once two reschedules are used', () => {
  const used = { ...scheduled, rescheduleCount: 2, isRescheduleWindowOpen: false };
  assert.equal(rescheduleOption(used), 'limit_reached');
});

test('the reschedules-left label reads in plain words', () => {
  assert.equal(reschedulesLeftLabel(0), '2 reschedules left');
  assert.equal(reschedulesLeftLabel(1), '1 reschedule left');
  assert.equal(reschedulesLeftLabel(2), 'No reschedules left');
  assert.equal(reschedulesLeftLabel(5), 'No reschedules left');
});

test('the success notice states the new count', () => {
  assert.equal(rescheduledNotice(1), 'Session time changed. 1 reschedule left.');
  assert.equal(rescheduledNotice(2), 'Session time changed. No reschedules left.');
});
