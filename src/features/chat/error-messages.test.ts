import assert from 'node:assert/strict';
import test from 'node:test';

import {
  toChatListErrorMessage,
  toChatLoadErrorMessage,
  toChatSendErrorMessage,
} from './error-messages';

test('toChatSendErrorMessage maps rate_limited, chat_closed, and constraint codes', () => {
  assert.match(toChatSendErrorMessage('rate_limited'), /too many messages/i);
  assert.match(toChatSendErrorMessage('chat_closed'), /closed/i);
  assert.match(
    toChatSendErrorMessage('new row violates check constraint "messages_content_trimmed_length"'),
    /1 and 1,000 characters/i,
  );
  assert.match(
    toChatSendErrorMessage('new row violates row-level security policy'),
    /cannot send/i,
  );
});

test('toChatSendErrorMessage hides raw database details on unknown errors', () => {
  const msg = toChatSendErrorMessage('relation "messages" does not exist');
  assert.doesNotMatch(msg, /relation/i);
  assert.match(msg, /Could not send/i);
});

test('toChatLoadErrorMessage hides raw errors safely', () => {
  assert.match(toChatLoadErrorMessage('network error'), /Could not load/i);
  assert.match(toChatLoadErrorMessage('JWT expired'), /Sign in again/i);
});

test('toChatListErrorMessage hides raw errors safely', () => {
  const msg = toChatListErrorMessage('relation "bookings" does not exist');
  assert.doesNotMatch(msg, /relation|bookings"/i);
  assert.match(msg, /Could not load your chats/i);
  assert.match(toChatListErrorMessage('JWT expired'), /Sign in again/i);
});
