import assert from 'node:assert/strict';
import test from 'node:test';

import { parseRatingDraft, starsLabel } from './schemas';

test('accepts every whole star from 1 to 5, without a comment', () => {
  for (const stars of [1, 2, 3, 4, 5]) {
    assert.deepEqual(parseRatingDraft({ stars, comment: '' }), {
      ok: true,
      value: { stars, comment: null },
    });
  }
});

test('refuses a missing, out-of-range or fractional star count', () => {
  for (const stars of [null, 0, 6, -1, 4.5, Number.NaN]) {
    const result = parseRatingDraft({ stars, comment: '' });
    assert.deepEqual(
      result,
      { ok: false, errors: { stars: 'Choose 1 to 5 stars.' } },
      String(stars),
    );
  }
});

test('trims the comment and keeps its inner line breaks', () => {
  assert.deepEqual(parseRatingDraft({ stars: 4, comment: '  Clear\nand patient \n' }), {
    ok: true,
    value: { stars: 4, comment: 'Clear\nand patient' },
  });
});

test('sends a blank comment as null, because the database refuses blank text', () => {
  assert.deepEqual(parseRatingDraft({ stars: 4, comment: ' \n\t ' }), {
    ok: true,
    value: { stars: 4, comment: null },
  });
});

test('accepts a 1000-character comment and refuses 1001, counted after trimming', () => {
  assert.equal(parseRatingDraft({ stars: 4, comment: ` ${'a'.repeat(1000)} ` }).ok, true);
  assert.deepEqual(parseRatingDraft({ stars: 4, comment: 'a'.repeat(1001) }), {
    ok: false,
    errors: { comment: 'Comments must be 1,000 characters or fewer.' },
  });
});

test('reports both problems at once', () => {
  const result = parseRatingDraft({ stars: null, comment: 'a'.repeat(1001) });
  assert.equal(result.ok, false);
  if (!result.ok) assert.deepEqual(Object.keys(result.errors).sort(), ['comment', 'stars']);
});

test('says the choice in words', () => {
  assert.equal(starsLabel(4), '4 of 5');
});
