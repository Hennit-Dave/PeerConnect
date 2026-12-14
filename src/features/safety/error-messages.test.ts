import assert from 'node:assert/strict';
import test from 'node:test';

import {
  isAlreadyBlocked,
  REPORT_CAP_MESSAGE,
  REPORT_FAILED_MESSAGE,
  REPORT_REFUSED_MESSAGE,
  toReportErrorMessage,
} from './error-messages';

test('every database refusal of a report shares one sentence', () => {
  for (const code of ['42501', '23514', '23503']) {
    assert.equal(toReportErrorMessage({ code, message: '' }), REPORT_REFUSED_MESSAGE, code);
  }
});

test('a dropped connection or an unknown code asks to try again', () => {
  for (const code of ['', 'PGRST301', '57014']) {
    assert.equal(toReportErrorMessage({ code, message: '' }), REPORT_FAILED_MESSAGE, code);
  }
});

test('the report cap has its own sentence, with no number in it', () => {
  const message = toReportErrorMessage({ code: 'P0001', message: 'report_cap_reached' });
  assert.equal(message, REPORT_CAP_MESSAGE);
  assert.doesNotMatch(message, /\d/);
});

test('another error the database raises is not taken for the cap', () => {
  assert.equal(
    toReportErrorMessage({ code: 'P0001', message: 'not_allowed' }),
    REPORT_FAILED_MESSAGE,
  );
});

test('no report message hints at a block', () => {
  const messages = [REPORT_REFUSED_MESSAGE, REPORT_FAILED_MESSAGE, REPORT_CAP_MESSAGE];
  assert.doesNotMatch(messages.join(' '), /block/i);
});

test('only a duplicate row counts as already blocked', () => {
  assert.equal(isAlreadyBlocked('23505'), true);
  assert.equal(isAlreadyBlocked('42501'), false);
});
