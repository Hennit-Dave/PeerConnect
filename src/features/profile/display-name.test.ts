import assert from 'node:assert/strict';
import test from 'node:test';

import { displayName } from './display-name';

test('a set name is shown, and a missing or blank one reads as unnamed', () => {
  assert.equal(displayName('Sam Rivera'), 'Sam Rivera');
  assert.equal(displayName(null), 'Unnamed student');
  assert.equal(displayName('   '), 'Unnamed student');
});
