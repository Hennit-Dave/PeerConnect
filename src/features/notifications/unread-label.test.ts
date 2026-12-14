import assert from 'node:assert/strict';
import test from 'node:test';

import { bellLabel, unreadBadgeText } from './unread-label';

test('the badge shows the number up to nine, then 9+', () => {
  assert.equal(unreadBadgeText(1), '1');
  assert.equal(unreadBadgeText(9), '9');
  assert.equal(unreadBadgeText(10), '9+');
  assert.equal(unreadBadgeText(250), '9+');
});

test('there is no badge at zero or while the number is unknown', () => {
  assert.equal(unreadBadgeText(0), null);
  assert.equal(unreadBadgeText(undefined), null);
});

test('the spoken name has the exact number, and none when there is nothing unread', () => {
  assert.equal(bellLabel(3), 'Notifications, 3 unread');
  assert.equal(bellLabel(12), 'Notifications, 12 unread');
  assert.equal(bellLabel(0), 'Notifications');
  assert.equal(bellLabel(undefined), 'Notifications');
});
