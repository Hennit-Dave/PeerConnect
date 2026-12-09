import assert from 'node:assert/strict';
import test from 'node:test';

import { createSendLock, draftAfterSend } from './send-lock';

function deferred() {
  let resolve: (value: boolean) => void = () => {};
  const promise = new Promise<boolean>((done) => {
    resolve = done;
  });
  return { promise, resolve };
}

test('holds the lock while a send is in flight and refuses a second send', async () => {
  const lock = createSendLock();
  const pending = deferred();
  let calls = 0;
  const send = () => {
    calls += 1;
    return pending.promise;
  };

  const first = lock.run(send);
  assert.equal(lock.isLocked(), true);
  assert.equal(await lock.run(send), 'busy');
  assert.equal(calls, 1);

  pending.resolve(true);
  assert.equal(await first, 'sent');
  assert.equal(lock.isLocked(), false);
});

test('releases the lock after a failed send, so the user can try again', async () => {
  const lock = createSendLock();
  assert.equal(await lock.run(async () => false), 'failed');
  assert.equal(lock.isLocked(), false);
  assert.equal(await lock.run(async () => true), 'sent');
});

test('releases the lock even when the send throws', async () => {
  const lock = createSendLock();
  await assert.rejects(
    lock.run(async () => {
      throw new Error('network');
    }),
  );
  assert.equal(lock.isLocked(), false);
});

test('clears the box only after a saved send', () => {
  assert.equal(draftAfterSend('See you at 3', 'sent'), '');
});

test('keeps the text after a failed send, so nothing typed is lost', () => {
  assert.equal(draftAfterSend('See you at 3', 'failed'), 'See you at 3');
  assert.equal(draftAfterSend('See you at 3', 'busy'), 'See you at 3');
});
