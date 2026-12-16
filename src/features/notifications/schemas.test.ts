import assert from 'node:assert/strict';
import test from 'node:test';

import { NOTIFICATION_COPY } from './constants';
import { notificationHref, parseNotificationRow } from './schemas';

const ID = '11111111-1111-4111-8111-111111111111';
const TARGET = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const VIEWER = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';

const row = (type: string, payload: unknown, readAt: string | null = null) => ({
  id: ID,
  type,
  payload,
  read_at: readAt,
  created_at: '2026-12-14T15:00:00.123456+00:00',
});

test('a matching request opens the request', () => {
  assert.equal(
    notificationHref('matching_request', { request_id: TARGET }, VIEWER),
    `/requests/${TARGET}`,
  );
});

test('a new message opens the chat, and every other session type opens the session', () => {
  const payload = { booking_id: TARGET };
  assert.equal(notificationHref('new_message', payload, VIEWER), `/chat?booking=${TARGET}`);
  for (const type of [
    'request_claimed',
    'booking_scheduled',
    'booking_rescheduled',
    'booking_cancelled',
  ] as const) {
    assert.equal(notificationHref(type, payload, VIEWER), `/bookings/${TARGET}`, type);
  }
});

// Changed on purpose (Dave, 2026-12-16): it used to open the session, which shows only the
// rating the viewer gave. Ratings stay blind, so it opens the viewer's own profile instead.
test('a rating received opens the viewer own profile, not the session', () => {
  assert.equal(
    notificationHref('rating_received', { booking_id: TARGET }, VIEWER),
    `/profile/${VIEWER}`,
  );
  assert.equal(
    notificationHref('rating_received', { booking_id: TARGET }, VIEWER.toUpperCase()),
    `/profile/${VIEWER}`,
  );
  assert.deepEqual(parseNotificationRow(row('rating_received', { booking_id: TARGET }), VIEWER), {
    id: ID,
    type: 'rating_received',
    href: `/profile/${VIEWER}`,
    createdAt: '2026-12-14T15:00:00.123456+00:00',
    isRead: false,
  });
});

test('the viewer id changes only the rating link', () => {
  const other = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
  for (const type of [
    'request_claimed',
    'booking_scheduled',
    'booking_rescheduled',
    'booking_cancelled',
    'new_message',
  ] as const) {
    assert.equal(
      notificationHref(type, { booking_id: TARGET }, other),
      notificationHref(type, { booking_id: TARGET }, VIEWER),
      type,
    );
  }
  assert.equal(
    notificationHref('matching_request', { request_id: TARGET }, other),
    `/requests/${TARGET}`,
  );
});

test('a missing or bad viewer id gives a rating row with no link, and no crash', () => {
  for (const viewer of ['', 'abc', `${VIEWER}/../../login`, `//evil.example/${VIEWER}`, ' ']) {
    const item = parseNotificationRow(row('rating_received', { booking_id: TARGET }), viewer);
    assert.equal(item.href, null, viewer);
    assert.equal(item.type, null, viewer);
  }
});

test('a rating row with a bad payload stays unlinked even with a good viewer id', () => {
  for (const payload of [null, {}, { booking_id: 'abc' }, { request_id: TARGET }]) {
    const item = parseNotificationRow(row('rating_received', payload), VIEWER);
    assert.equal(item.href, null, JSON.stringify(payload));
  }
});

test('parses a row and keeps the exact timestamp, which the next page starts from', () => {
  assert.deepEqual(parseNotificationRow(row('request_claimed', { booking_id: TARGET }), VIEWER), {
    id: ID,
    type: 'request_claimed',
    href: `/bookings/${TARGET}`,
    createdAt: '2026-12-14T15:00:00.123456+00:00',
    isRead: false,
  });
  const read = row('request_claimed', { booking_id: TARGET }, '2026-12-14T16:00:00Z');
  assert.equal(parseNotificationRow(read, VIEWER).isRead, true);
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
    const item = parseNotificationRow(row('booking_cancelled', payload), VIEWER);
    assert.equal(item.href, null, JSON.stringify(payload));
    assert.equal(item.type, null, JSON.stringify(payload));
  }
});

test('an unknown type gives a plain row with no link, even with a good id', () => {
  for (const type of ['account_suspended', '', 'toString', '__proto__', 'MATCHING_REQUEST']) {
    const item = parseNotificationRow(
      row(type, { booking_id: TARGET, request_id: TARGET }),
      VIEWER,
    );
    assert.equal(item.href, null, type);
    assert.equal(item.type, null, type);
  }
});

test('no line claims that anyone is verified', () => {
  for (const copy of Object.values(NOTIFICATION_COPY)) assert.doesNotMatch(copy, /verified/i);
});
