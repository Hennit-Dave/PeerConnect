import assert from 'node:assert/strict';
import test from 'node:test';

import {
  formatLocalDateHeading,
  formatLocalTimeOfDay,
  localDateKey,
  previewWindowUtc,
} from './format';

const TOKYO = 'Asia/Tokyo';

test('formatLocalTimeOfDay renders the wall clock in the given zone', () => {
  assert.equal(formatLocalTimeOfDay('2027-03-08T14:00:00.000Z', TOKYO, 'en-US'), '11:00 PM');
});

test('formatLocalDateHeading uses the local calendar day', () => {
  assert.equal(
    formatLocalDateHeading('2027-03-08T16:00:00.000Z', TOKYO, 'en-US'),
    'Tuesday, Mar 9',
  );
});

test('localDateKey groups by the zone calendar day', () => {
  assert.equal(localDateKey('2027-03-08T14:00:00.000Z', TOKYO), '2027-03-08');
  assert.equal(localDateKey('2027-03-08T16:00:00.000Z', TOKYO), '2027-03-09');
});

test('previewWindowUtc is a half-open span of the given number of days', () => {
  assert.deepEqual(previewWindowUtc(Date.parse('2027-03-08T00:00:00.000Z'), 14), {
    startIso: '2027-03-08T00:00:00.000Z',
    endIso: '2027-03-22T00:00:00.000Z',
  });
});

test('formatters return an empty string for a bad timestamp', () => {
  assert.equal(formatLocalTimeOfDay('not-a-time', TOKYO, 'en-US'), '');
  assert.equal(formatLocalDateHeading('not-a-time', TOKYO, 'en-US'), '');
  assert.equal(localDateKey('not-a-time', TOKYO), '');
});
