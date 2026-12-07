import assert from 'node:assert/strict';
import test from 'node:test';

import { endSession } from './end-session';

function fakeClient(options: { cleanup?: () => Promise<unknown>; signOutError?: string } = {}) {
  const calls: string[] = [];
  return {
    calls,
    removeAllChannels: () => {
      calls.push('removeAllChannels');
      return options.cleanup ? options.cleanup() : Promise.resolve([]);
    },
    auth: {
      signOut: async () => {
        calls.push('signOut');
        return { error: options.signOutError ? { message: options.signOutError } : null };
      },
    },
  };
}

test('sign-out removes the channels first, then ends the session', async () => {
  const client = fakeClient();

  assert.deepEqual(await endSession(client), { hasLeftoverChannels: false });
  assert.deepEqual(client.calls, ['removeAllChannels', 'signOut']);
});

test('sign-out still runs when channel cleanup rejects', async () => {
  const client = fakeClient({ cleanup: () => Promise.reject(new Error('socket gone')) });

  assert.deepEqual(await endSession(client), { hasLeftoverChannels: true });
  assert.deepEqual(client.calls, ['removeAllChannels', 'signOut']);
});

test('sign-out still runs when channel cleanup throws', async () => {
  const client = fakeClient({
    cleanup: () => {
      throw new Error('teardown failed');
    },
  });

  assert.deepEqual(await endSession(client), { hasLeftoverChannels: true });
  assert.deepEqual(client.calls, ['removeAllChannels', 'signOut']);
});

test('a refused sign-out is reported in plain words', async () => {
  const client = fakeClient({ signOutError: 'upstream detail' });

  await assert.rejects(endSession(client), {
    message: 'Something went wrong. Please try again.',
  });
});
