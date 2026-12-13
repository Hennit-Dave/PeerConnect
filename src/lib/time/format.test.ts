import assert from 'node:assert/strict';
import test from 'node:test';

import {
  formatChatTimestamp,
  formatLocalDateHeading,
  formatLocalSession,
  formatLocalTimeOfDay,
  formatLocalTimeSpan,
  formatUtcRangeInLocalTime,
  localDateKey,
  previewWindowUtc,
} from './format';

const TOKYO = 'Asia/Tokyo';
const LOS_ANGELES = 'America/Los_Angeles';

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

test('formatLocalSession names the day once and the time range once, in the given zone', () => {
  assert.equal(
    formatLocalSession('2027-03-08T20:00:00Z', '2027-03-08T21:00:00Z', 'America/Chicago', 'en-US'),
    'Monday, Mar 8, 2:00–3:00 PM',
  );
  assert.equal(
    formatLocalSession('2027-03-08T20:00:00Z', '2027-03-08T21:00:00Z', TOKYO, 'en-US'),
    'Tuesday, Mar 9, 5:00–6:00 AM',
  );
});

test('formatLocalSession keeps both halves of the day when the range crosses noon', () => {
  assert.equal(
    formatLocalSession('2026-12-14T19:30:00Z', '2026-12-14T20:30:00Z', LOS_ANGELES, 'en-US'),
    'Monday, Dec 14, 11:30 AM–12:30 PM',
  );
});

test('formatLocalSession names both days when the session crosses midnight', () => {
  assert.equal(
    formatLocalSession('2026-12-15T07:30:00Z', '2026-12-15T08:30:00Z', LOS_ANGELES, 'en-US'),
    'Monday, Dec 14, 11:30 PM – Tuesday, Dec 15, 12:30 AM',
  );
  assert.equal(formatLocalSession('bad', 'bad', TOKYO, 'en-US'), '');
});

test('two sessions in one sentence read with a single "to" between them', () => {
  const from = formatLocalSession(
    '2026-12-14T17:00:00Z',
    '2026-12-14T18:00:00Z',
    LOS_ANGELES,
    'en-US',
  );
  const to = formatLocalSession(
    '2026-12-14T18:15:00Z',
    '2026-12-14T19:15:00Z',
    LOS_ANGELES,
    'en-US',
  );
  assert.equal(
    `Move this session from ${from} to ${to}?`,
    'Move this session from Monday, Dec 14, 9:00–10:00 AM to Monday, Dec 14, 10:15–11:15 AM?',
  );
});

test('formatLocalTimeSpan writes a same-day range with one dash and one am/pm', () => {
  assert.equal(
    formatLocalTimeSpan('2026-12-14T21:00:00Z', '2026-12-14T22:00:00Z', LOS_ANGELES, 'en-US'),
    '1:00–2:00 PM',
  );
  assert.equal(
    formatLocalTimeSpan('2026-12-14T19:30:00Z', '2026-12-14T20:30:00Z', LOS_ANGELES, 'en-US'),
    '11:30 AM–12:30 PM',
  );
});

test('formatLocalTimeSpan names the second day when the span crosses midnight', () => {
  assert.equal(
    formatLocalTimeSpan('2027-03-08T14:00:00Z', '2027-03-08T15:00:00Z', TOKYO, 'en-US'),
    '11:00 PM to Tuesday, Mar 9, 12:00 AM',
  );
  assert.equal(formatLocalTimeSpan('bad', 'bad', TOKYO, 'en-US'), '');
});

test('formatUtcRangeInLocalTime writes a same-day range with one dash and the short zone', () => {
  assert.equal(
    formatUtcRangeInLocalTime('2026-12-15T22:00:00Z', '2026-12-15T23:00:00Z', LOS_ANGELES, 'en-US'),
    'Tue, Dec 15, 2:00–3:00 PM PST',
  );
  assert.equal(
    formatUtcRangeInLocalTime('2026-12-15T19:30:00Z', '2026-12-15T20:30:00Z', LOS_ANGELES, 'en-US'),
    'Tue, Dec 15, 11:30 AM–12:30 PM PST',
  );
});

test('formatUtcRangeInLocalTime names both days when the range crosses midnight', () => {
  assert.equal(
    formatUtcRangeInLocalTime('2026-12-15T07:30:00Z', '2026-12-15T08:30:00Z', LOS_ANGELES, 'en-US'),
    'Mon, Dec 14, 11:30 PM – Tue, Dec 15, 12:30 AM PST',
  );
  assert.equal(formatUtcRangeInLocalTime('bad', 'bad', LOS_ANGELES, 'en-US'), '');
  assert.equal(formatUtcRangeInLocalTime('2026-12-15T07:30:00Z', 'bad', LOS_ANGELES, 'en-US'), '');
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
