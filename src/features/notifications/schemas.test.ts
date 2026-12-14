import assert from 'node:assert/strict';
import test from 'node:test';

import { NOTIFICATION_COPY } from './constants';
import { notificationHref, parseNotificationRow } from './schemas';

const ID = '11111111-1111-4111-8111-111111111111';
const TARGET = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';

const row = (type: string, payload: unknown, readAt: string | null = null) => ({
  id: ID,
  type,
  payload,
  read_at: readAt,
  created_at: '2026-12-14T15:00:00.123456+00:00',
});

test('a matching request opens the request', () => {
  assert.equal(notificationHref('matching_request', { request_id: TARGET }), `/requests/${TARGET}`);
});

test('a new message opens the chat, and every other type opens the session', () => {
  const payload = { booking_id: TARGET };
  assert.equal(notificationHref('new_message', payload), `/chat?booking=${TARGET}`);
  for (const type of [
    'request_claimed',
    'booking_scheduled',
    'booking_rescheduled',
    'booking_cancelled',
    'rating_received',
  ] as const) {
    assert.equal(notificationHref(type, payload), `/bookings/${TARGET}`, type);
  }
});

test('parses a row and keeps the exact timestamp, which the next page starts from', () => {
  assert.deepEqual(parseNotificationRow(row('request_claimed', { booking_id: TARGET })), {
    id: ID,
    type: 'request_claimed',
    href: `/bookings/${TARGET}`,
    createdAt: '2026-12-14T15:00:00.123456+00:00',
    isRead: false,
  });
  const read = row('request_claimed', { booking_id: TARGET }, '2026-12-14T16:00:00Z');
  assert.equal(parseNotificationRow(read).isRead, true);
});

test('a bad payload gives a plain row with no link', () => {
  const bad: unknown[] = [
    null,
    'text',
    42,
    [],
    {},
    { request_id: TARGET },
    { booking_id: null },
    { booking_id: 7 },
    { booking_id: 'abc' },
    { booking_id: `${TARGET}/../../login` },
    { booking_id: `//evil.example/${TARGET}` },
    { booking_id: [TARGET] },
    Object.create({ booking_id: TARGET }),
  ];
  for (const payload of bad) {
    const item = parseNotificationRow(row('booking_cancelled', payload));
    assert.equal(item.href, null, JSON.stringify(payload));
    assert.equal(item.type, null, JSON.stringify(payload));
  }
});

test('an unknown type gives a plain row with no link, even with a good id', () => {
  for (const type of ['account_suspended', '', 'toString', '__proto__', 'MATCHING_REQUEST']) {
    const item = parseNotificationRow(row(type, { booking_id: TARGET, request_id: TARGET }));
    assert.equal(item.href, null, type);
    assert.equal(item.type, null, type);
  }
});

test('no line claims that anyone is verified', () => {
  for (const copy of Object.values(NOTIFICATION_COPY)) assert.doesNotMatch(copy, /verified/i);
});
