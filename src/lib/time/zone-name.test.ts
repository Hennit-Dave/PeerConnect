import assert from 'node:assert/strict';
import test from 'node:test';

import { formatTimeZoneName, formatTimeZonePair } from './zone-name';

const WINTER = '2026-12-14T17:00:00Z';
const SUMMER = '2027-07-14T17:00:00Z';

test('names a zone in plain words instead of its id', () => {
  assert.equal(formatTimeZoneName('America/Los_Angeles', 'en-US', WINTER), 'Pacific Time');
  assert.equal(formatTimeZoneName('America/Chicago', 'en-US', WINTER), 'Central Time');
  assert.equal(formatTimeZoneName('Africa/Lagos', 'en-US', WINTER), 'West Africa Time');
});

test('the generic name stays the same across daylight saving', () => {
  assert.equal(
    formatTimeZoneName('America/Los_Angeles', 'en-US', SUMMER),
    formatTimeZoneName('America/Los_Angeles', 'en-US', WINTER),
  );
});

test('falls back to the long name when the generic one is only an offset', () => {
  // Intl gives "GMT+00:00" as the generic name of UTC.
  assert.equal(formatTimeZoneName('UTC', 'en-US', WINTER), 'Coordinated Universal Time');
});

test('a zone Intl does not know, or a bad moment, keeps the id instead of throwing', () => {
  assert.equal(formatTimeZoneName('Not/AZone', 'en-US', WINTER), 'Not/AZone');
  assert.equal(formatTimeZoneName('America/Chicago', 'en-US', 'not-a-time'), 'America/Chicago');
});

test('works without a moment, using the current one', () => {
  assert.equal(formatTimeZoneName('America/Chicago', 'en-US'), 'Central Time');
});

test('two zones with different names are both named in plain words', () => {
  assert.deepEqual(formatTimeZonePair('America/Chicago', 'America/Los_Angeles', 'en-US', WINTER), [
    'Central Time',
    'Pacific Time',
  ]);
});

test('two zones that share a plain name both keep their ids', () => {
  assert.deepEqual(formatTimeZonePair('America/New_York', 'America/Detroit', 'en-US', WINTER), [
    'America/New_York',
    'America/Detroit',
  ]);
});

test('an unknown id in a pair stays as it is, and the other zone is still named', () => {
  assert.deepEqual(formatTimeZonePair('Not/AZone', 'America/Chicago', 'en-US', WINTER), [
    'Not/AZone',
    'Central Time',
  ]);
});
