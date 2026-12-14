import assert from 'node:assert/strict';
import test from 'node:test';

import { parseReportReason } from './schemas';

test('trims the reason and keeps its inner line breaks', () => {
  assert.deepEqual(parseReportReason('  Was rude\nin chat \n'), {
    ok: true,
    value: 'Was rude\nin chat',
  });
});

test('refuses an empty or whitespace-only reason', () => {
  for (const reason of ['', '   ', ' \n\t ']) {
    assert.deepEqual(parseReportReason(reason), { ok: false, error: 'Write what happened.' });
  }
});

test('accepts 1000 characters and refuses 1001, counted after trimming', () => {
  assert.equal(parseReportReason(` ${'a'.repeat(1000)} `).ok, true);
  assert.deepEqual(parseReportReason('a'.repeat(1001)), {
    ok: false,
    error: 'Reasons must be 1,000 characters or fewer.',
  });
});
