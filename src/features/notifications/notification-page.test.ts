import assert from 'node:assert/strict';
import test from 'node:test';

import { NOTIFICATION_PAGE_SIZE } from './constants';
import { toNotificationPage } from './notification-page';

const VIEWER = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';

const rows = (count: number) =>
  Array.from({ length: count }, (_, index) => ({
    id: `row-${index}`,
    type: 'new_message',
    payload: {},
    read_at: null,
    created_at: `time-${index}`,
  }));

test('a full page with nothing after it offers no more', () => {
  const page = toNotificationPage(rows(NOTIFICATION_PAGE_SIZE), VIEWER);
  assert.equal(page.items.length, 20);
  assert.equal(page.nextCursor, undefined);
});

test('the extra row is not shown, and the next page starts after the last one that is', () => {
  const page = toNotificationPage(rows(NOTIFICATION_PAGE_SIZE + 1), VIEWER);
  assert.equal(page.items.length, 20);
  assert.deepEqual(page.nextCursor, { createdAt: 'time-19', id: 'row-19' });
});

test('no rows give an empty last page', () => {
  assert.deepEqual(toNotificationPage([], VIEWER), { items: [], nextCursor: undefined });
});
