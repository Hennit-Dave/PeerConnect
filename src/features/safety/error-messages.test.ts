import assert from 'node:assert/strict';
import test from 'node:test';

import {
  isAlreadyBlocked,
  REPORT_FAILED_MESSAGE,
  REPORT_REFUSED_MESSAGE,
  toReportErrorMessage,
} from './error-messages';

test('every database refusal of a report shares one sentence', () => {
  for (const code of ['42501', '23514', '23503']) {
    assert.equal(toReportErrorMessage(code), REPORT_REFUSED_MESSAGE, code);
  }
});

test('a dropped connection or an unknown code asks to try again', () => {
  for (const code of ['', 'PGRST301', '57014']) {
    assert.equal(toReportErrorMessage(code), REPORT_FAILED_MESSAGE, code);
  }
});

test('no report message hints at a block', () => {
  assert.doesNotMatch(`${REPORT_REFUSED_MESSAGE} ${REPORT_FAILED_MESSAGE}`, /block/i);
});

test('only a duplicate row counts as already blocked', () => {
  assert.equal(isAlreadyBlocked('23505'), true);
  assert.equal(isAlreadyBlocked('42501'), false);
});
