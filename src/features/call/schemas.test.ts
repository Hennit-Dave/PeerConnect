import assert from 'node:assert/strict';
import test from 'node:test';

import { isLocalLeave, parseBookingId, parseCallAccess } from './schemas';

const row = (overrides: Record<string, unknown> = {}) => ({
  state: 'too_early',
  opens_at: '2026-12-10T14:50:00+00:00',
  starts_at: '2026-12-10T15:00:00+00:00',
  ends_at: '2026-12-10T16:00:00+00:00',
  room_url: null,
  ...overrides,
});

test('a too_early row maps to camelCase with no room URL', () => {
  assert.deepEqual(parseCallAccess([row()]), {
    state: 'too_early',
    opensAtUtc: '2026-12-10T14:50:00+00:00',
    startsAtUtc: '2026-12-10T15:00:00+00:00',
    endsAtUtc: '2026-12-10T16:00:00+00:00',
    roomUrl: null,
  });
});

test('a ready row needs an https room URL, and only ready may carry one', () => {
  const url = 'https://peerconnect.digitalsamba.com/abc';
  assert.equal(parseCallAccess([row({ state: 'ready', room_url: url })])?.roomUrl, url);
  assert.equal(parseCallAccess([row({ state: 'ready', room_url: null })]), null);
  assert.equal(parseCallAccess([row({ state: 'ready', room_url: 'http://x.test/r' })]), null);
  assert.equal(parseCallAccess([row({ state: 'ready', room_url: 'javascript:alert(1)' })]), null);
  assert.equal(parseCallAccess([row({ state: 'preparing', room_url: url })]), null);
});

test('waiting_for_time may have no times at all', () => {
  const access = parseCallAccess([
    row({ state: 'waiting_for_time', opens_at: null, starts_at: null, ends_at: null }),
  ]);
  assert.equal(access?.state, 'waiting_for_time');
  assert.equal(access?.opensAtUtc, null);
});

test('anything unexpected is refused instead of guessed', () => {
  assert.equal(parseCallAccess(null), null);
  assert.equal(parseCallAccess([]), null);
  assert.equal(parseCallAccess([row(), row()]), null);
  assert.equal(parseCallAccess([row({ state: 'open' })]), null);
  assert.equal(parseCallAccess([row({ opens_at: 5 })]), null);
  assert.equal(parseCallAccess([row({ opens_at: null })]), null);
  assert.equal(parseCallAccess([{ state: 'ended' }]), null);
});

test('parseBookingId lower-cases a uuid and refuses anything else', () => {
  assert.equal(
    parseBookingId('00000000-0000-0000-0000-0000000000AB'),
    '00000000-0000-0000-0000-0000000000ab',
  );
  assert.equal(parseBookingId('abc'), null);
  assert.equal(parseBookingId(''), null);
});

test('isLocalLeave is true only for this device leaving', () => {
  assert.equal(
    isLocalLeave({ type: 'userLeft', data: { type: 'local', user: { id: 'u' } } }),
    true,
  );
  assert.equal(
    isLocalLeave({ type: 'userLeft', data: { type: 'remote', user: { id: 'u' } } }),
    false,
  );
  assert.equal(isLocalLeave({ type: 'userLeft' }), false);
  assert.equal(isLocalLeave(null), false);
  assert.equal(isLocalLeave('local'), false);
});
