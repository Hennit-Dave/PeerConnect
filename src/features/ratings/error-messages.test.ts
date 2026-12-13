import assert from 'node:assert/strict';
import test from 'node:test';

import {
  RATING_ALREADY_RATED_MESSAGE,
  RATING_NOT_ALLOWED_MESSAGE,
  RATING_SEND_FAILED_MESSAGE,
  toSubmitRatingError,
} from './error-messages';

test('a second rating says the session is already rated', () => {
  const error = toSubmitRatingError('23505');
  assert.equal(error.kind, 'already_rated');
  assert.equal(error.message, RATING_ALREADY_RATED_MESSAGE);
});

test('a policy refusal says who can rate', () => {
  const error = toSubmitRatingError('42501');
  assert.equal(error.kind, 'not_allowed');
  assert.equal(error.message, RATING_NOT_ALLOWED_MESSAGE);
});

test('a dropped connection or an unknown code asks to try again', () => {
  for (const code of ['', '23514', 'PGRST301']) {
    const error = toSubmitRatingError(code);
    assert.equal(error.kind, 'failed', code);
    assert.equal(error.message, RATING_SEND_FAILED_MESSAGE);
  }
});
