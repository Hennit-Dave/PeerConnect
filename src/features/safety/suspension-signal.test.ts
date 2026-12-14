import assert from 'node:assert/strict';
import test from 'node:test';

import { isServerAnswer, isSuspended } from './suspension-signal';

test('a finished read or write counts as an answer, failed or not', () => {
  assert.equal(isServerAnswer({ type: 'updated', action: { type: 'success' } }), true);
  assert.equal(isServerAnswer({ type: 'updated', action: { type: 'error' } }), true);
});

test('starting, pausing and cache-only writes do not count', () => {
  assert.equal(isServerAnswer({ type: 'updated', action: { type: 'fetch' } }), false);
  assert.equal(isServerAnswer({ type: 'updated', action: { type: 'pending' } }), false);
  assert.equal(
    isServerAnswer({ type: 'updated', action: { type: 'success', manual: true } }),
    false,
  );
  assert.equal(isServerAnswer({ type: 'added' }), false);
});

test('an own profile that reads back empty means suspended', () => {
  assert.equal(isSuspended(null, false), true);
});

test('a readable own profile means not suspended, whatever the page load said', () => {
  assert.equal(isSuspended({ id: 'x' }, true), false);
  assert.equal(isSuspended({ id: 'x' }, false), false);
});

test('before the first answer, or after a failed one, the page load decides', () => {
  assert.equal(isSuspended(undefined, true), true);
  assert.equal(isSuspended(undefined, false), false);
});
