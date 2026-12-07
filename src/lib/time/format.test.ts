import assert from 'node:assert/strict';
import test from 'node:test';

import {
  formatChatTimestamp,
  formatLocalDateHeading,
  formatLocalSession,
  formatLocalTimeOfDay,
  formatLocalTimeSpan,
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

test('formatLocalSession names the day and both times in the given zone', () => {
  assert.equal(
    formatLocalSession('2027-03-08T20:00:00Z', '2027-03-08T21:00:00Z', 'America/Chicago', 'en-US'),
    'Monday, Mar 8, 2:00 PM to 3:00 PM',
  );
  assert.equal(
    formatLocalSession('2027-03-08T20:00:00Z', '2027-03-08T21:00:00Z', TOKYO, 'en-US'),
    'Tuesday, Mar 9, 5:00 AM to 6:00 AM',
  );
});

test('formatLocalTimeSpan names the second day when the span crosses midnight', () => {
  assert.equal(
    formatLocalTimeSpan('2027-03-08T14:00:00Z', '2027-03-08T15:00:00Z', TOKYO, 'en-US'),
    '11:00 PM to Tuesday, Mar 9, 12:00 AM',
  );
  assert.equal(formatLocalTimeSpan('bad', 'bad', TOKYO, 'en-US'), '');
});

test('formatChatTimestamp shows only time today and includes date on earlier days', () => {
  const nowIso = '2027-03-08T18:00:00.000Z';
  assert.equal(formatChatTimestamp('2027-03-08T16:00:00.000Z', nowIso, TOKYO, 'en-US'), '1:00 AM');
  assert.equal(
    formatChatTimestamp('2027-03-08T14:00:00.000Z', nowIso, TOKYO, 'en-US'),
    'Mar 8, 11:00 PM',
  );
  assert.equal(formatChatTimestamp('bad', nowIso, TOKYO, 'en-US'), '');
});
