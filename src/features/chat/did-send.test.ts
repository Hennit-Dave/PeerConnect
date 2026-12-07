import assert from 'node:assert/strict';
import test from 'node:test';

import { didSend } from './did-send';

test('reports a send that resolved, so the draft can be cleared', async () => {
  assert.equal(await didSend(async () => 'saved'), true);
});

test('reports a refused send without rejecting, so the draft is kept', async () => {
  const refused = async () => {
    throw new Error('rate_limited');
  };

  assert.equal(await didSend(refused), false);
});
