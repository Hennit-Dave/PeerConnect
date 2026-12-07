import assert from 'node:assert/strict';
import test from 'node:test';

import { parseMessageDraft } from './schemas';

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
