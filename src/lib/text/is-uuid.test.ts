import assert from 'node:assert/strict';
import test from 'node:test';

import { isUuid } from './is-uuid';

test('accepts a uuid in either case and rejects anything else', () => {
  assert.equal(isUuid('00000000-0000-0000-0000-00000000f201'), true);
  assert.equal(isUuid('00000000-0000-0000-0000-00000000F201'), true);
  assert.equal(isUuid('not-a-uuid'), false);
  assert.equal(isUuid('00000000-0000-0000-0000-00000000f201 '), false);
  assert.equal(isUuid(''), false);
});
