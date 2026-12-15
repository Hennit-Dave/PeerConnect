import assert from 'node:assert/strict';
import test, { mock } from 'node:test';

import { logMarkChatReadFailure } from './log-mark-chat-read-failure';

test('logs only the fixed event name when marking a chat read fails', () => {
  const errorLog = mock.method(console, 'error', () => {});
  try {
    logMarkChatReadFailure();

    assert.equal(errorLog.mock.callCount(), 1);
    assert.deepEqual(errorLog.mock.calls[0]?.arguments, ['mark_chat_read_failed']);
  } finally {
    errorLog.mock.restore();
  }
});
