import assert from 'node:assert/strict';
import test from 'node:test';

import { parseChatBookingId, parseMessageDraft } from './schemas';

test('parseMessageDraft trims outer whitespace while keeping inner newlines', () => {
  assert.deepEqual(parseMessageDraft('  Hello\nSee you soon  '), {
    ok: true,
    content: 'Hello\nSee you soon',
  });
});

test('parseMessageDraft rejects empty or whitespace-only text', () => {
  assert.equal(parseMessageDraft('   \n\t  ').ok, false);
  assert.equal(parseMessageDraft('').ok, false);
});

test('parseMessageDraft allows 1000 trimmed chars and rejects 1001 trimmed chars', () => {
  const maxOk = parseMessageDraft(`  ${'a'.repeat(1000)}  `);
  assert.equal(maxOk.ok, true);
  if (maxOk.ok) {
    assert.equal(maxOk.content.length, 1000);
  }

  const tooLong = parseMessageDraft('a'.repeat(1001));
  assert.equal(tooLong.ok, false);
});

test('parseChatBookingId accepts one uuid and lowercases it', () => {
  assert.equal(
    parseChatBookingId('AAAAAAAA-1111-4111-8111-111111111111'),
    'aaaaaaaa-1111-4111-8111-111111111111',
  );
});

test('parseChatBookingId rejects a missing, malformed or padded id', () => {
  for (const raw of [
    null,
    undefined,
    '',
    'abc',
    '1; drop table bookings',
    ' aaaaaaaa-1111-4111-8111-111111111111',
    'aaaaaaaa-1111-4111-8111-111111111111,bbbbbbbb-1111-4111-8111-111111111111',
  ]) {
    assert.equal(parseChatBookingId(raw), null, String(raw));
  }
});
