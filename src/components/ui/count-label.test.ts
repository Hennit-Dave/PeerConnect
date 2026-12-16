import assert from 'node:assert/strict';
import { test } from 'node:test';

import { countLabel, describeCount, formatCount } from './count-label';

const SESSIONS = { one: 'session', other: 'sessions' };

test('an uncapped count shows the exact number', () => {
  assert.equal(formatCount(0, false), '0');
  assert.equal(formatCount(3, false), '3');
  assert.equal(formatCount(25, false), '25');
});

test('a capped count never claims an exact number', () => {
  assert.equal(formatCount(25, true), '25+');
  assert.equal(formatCount(20, true), '20+');
  assert.equal(formatCount(100, true), '100+');
  assert.equal(formatCount(10, true), '10+');
});

test('the spoken count uses the right word for one and for many', () => {
  assert.equal(describeCount(1, false, SESSIONS), '1 session');
  assert.equal(describeCount(0, false, SESSIONS), '0 sessions');
  assert.equal(describeCount(3, false, SESSIONS), '3 sessions');
});

test('a capped spoken count says "or more"', () => {
  assert.equal(describeCount(25, true, SESSIONS), '25 or more sessions');
  assert.equal(describeCount(1, true, SESSIONS), '1 or more sessions');
});

test('the chip and the spoken label come from the same count', () => {
  assert.deepEqual(countLabel(3, false, SESSIONS), { label: '3', spokenLabel: '3 sessions' });
  assert.deepEqual(countLabel(25, true, SESSIONS), {
    label: '25+',
    spokenLabel: '25 or more sessions',
  });
});
