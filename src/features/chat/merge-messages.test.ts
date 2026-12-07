import assert from 'node:assert/strict';
import test from 'node:test';

import { mergeMessages, normalizeFetchedMessages, type ChatMessage } from './merge-messages';

function makeMsg(id: string, createdAt: string, content = id): ChatMessage {
  return {
    id,
    bookingId: 'b1',
    senderId: 'u1',
    content,
    createdAt,
    readAt: null,
  };
}

test('normalizeFetchedMessages orders oldest-first and sets hasMoreHistory at cap', () => {
  const rows = [makeMsg('2', '2026-12-07T12:01:00Z'), makeMsg('1', '2026-12-07T12:00:00Z')];
  const small = normalizeFetchedMessages(rows);
  assert.deepEqual(
    small.messages.map((m) => m.id),
    ['1', '2'],
  );
  assert.equal(small.hasMoreHistory, false);

  const full = normalizeFetchedMessages(
    Array.from({ length: 200 }, (_, i) =>
      makeMsg(String(i).padStart(3, '0'), `2026-12-07T12:00:${String(i % 60).padStart(2, '0')}Z`),
    ),
  );
  assert.equal(full.hasMoreHistory, true);
});

test('mergeMessages deduplicates by id and bounds to newest limit', () => {
  const initial = [
    makeMsg('a', '2026-12-07T12:00:00Z', 'first'),
    makeMsg('b', '2026-12-07T12:01:00Z', 'second'),
  ];

  const deduped = mergeMessages(initial, makeMsg('a', '2026-12-07T12:00:00Z', 'updated'));
  assert.equal(deduped.length, 2);
  assert.equal(deduped[0].content, 'updated');

  const capped = mergeMessages(initial, makeMsg('c', '2026-12-07T12:02:00Z', 'third'), 2);
  assert.deepEqual(
    capped.map((m) => m.id),
    ['b', 'c'],
  );
});
