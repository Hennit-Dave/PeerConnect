import assert from 'node:assert/strict';
import test from 'node:test';

import { UNNAMED_STUDENT } from '@/features/profile/display-name';

import {
  buildChatList,
  lastMessageLine,
  splitChatList,
  type ChatListItem,
  type ChatListRow,
} from './chat-list';
import { CHAT_LIST_LIMIT } from './constants';

const VIEWER = 'viewer';
const NONE = new Set<string>();

function makeRow(overrides: Partial<ChatListRow> & { bookingId: string }): ChatListRow {
  return {
    status: 'confirmed',
    createdAt: '2026-12-01T10:00:00+00:00',
    requester: { id: VIEWER, fullName: 'Viewer Person' },
    tutor: { id: 'tutor', fullName: 'Tia Tutor' },
    lastMessage: null,
    ...overrides,
  };
}

test('sorts by last message time, newest first', () => {
  const rows = [
    makeRow({
      bookingId: 'old',
      lastMessage: { senderId: 'tutor', content: 'a', createdAt: '2026-12-05T09:00:00+00:00' },
    }),
    makeRow({
      bookingId: 'new',
      lastMessage: { senderId: 'tutor', content: 'b', createdAt: '2026-12-06T09:00:00.25+00:00' },
    }),
  ];
  assert.deepEqual(
    buildChatList(rows, NONE, VIEWER).map((item) => item.bookingId),
    ['new', 'old'],
  );
});

test('uses the booking creation time for a chat with no messages', () => {
  const rows = [
    makeRow({
      bookingId: 'talked',
      createdAt: '2026-12-01T00:00:00+00:00',
      lastMessage: { senderId: 'tutor', content: 'hi', createdAt: '2026-12-03T00:00:00+00:00' },
    }),
    makeRow({ bookingId: 'fresh', createdAt: '2026-12-04T00:00:00+00:00' }),
    makeRow({ bookingId: 'stale', createdAt: '2026-11-20T00:00:00+00:00' }),
  ];
  const items = buildChatList(rows, NONE, VIEWER);
  assert.deepEqual(
    items.map((item) => item.bookingId),
    ['fresh', 'talked', 'stale'],
  );
  assert.equal(items[0].lastLine, null);
  assert.equal(items[0].lastMessageAt, null);
});

test('breaks an exact tie by booking id, so the order is stable', () => {
  const rows = [makeRow({ bookingId: 'b' }), makeRow({ bookingId: 'a' })];
  assert.deepEqual(
    buildChatList(rows, NONE, VIEWER).map((item) => item.bookingId),
    ['a', 'b'],
  );
});

test('prefixes "You: " only on a message the viewer sent', () => {
  assert.equal(
    lastMessageLine({ senderId: VIEWER, content: 'See you', createdAt: '' }, VIEWER),
    'You: See you',
  );
  assert.equal(
    lastMessageLine({ senderId: 'tutor', content: 'See you', createdAt: '' }, VIEWER),
    'See you',
  );
});

test('folds a multi-line message into one line', () => {
  assert.equal(
    lastMessageLine(
      { senderId: 'tutor', content: '  Line one\n\n  line two\t ', createdAt: '' },
      VIEWER,
    ),
    'Line one line two',
  );
});

test('names the other participant, whichever side the viewer is on', () => {
  const asRequester = buildChatList([makeRow({ bookingId: 'x' })], NONE, VIEWER)[0];
  assert.equal(asRequester.partnerId, 'tutor');
  assert.equal(asRequester.partnerName, 'Tia Tutor');

  const asTutor = buildChatList(
    [
      makeRow({
        bookingId: 'y',
        requester: { id: 'req', fullName: 'Rae Requester' },
        tutor: { id: VIEWER, fullName: 'Viewer Person' },
      }),
    ],
    NONE,
    VIEWER,
  )[0];
  assert.equal(asTutor.partnerId, 'req');
  assert.equal(asTutor.partnerName, 'Rae Requester');
});

test('falls back to the shared unnamed label when the other person has no name', () => {
  for (const fullName of [null, '', '   ']) {
    const item = buildChatList(
      [makeRow({ bookingId: 'x', tutor: { id: 'tutor', fullName } })],
      NONE,
      VIEWER,
    )[0];
    assert.equal(item.partnerName, UNNAMED_STUDENT);
  }
});

test('marks unread only for bookings in the unread set', () => {
  const items = buildChatList(
    [makeRow({ bookingId: 'a' }), makeRow({ bookingId: 'b' })],
    new Set(['b']),
    VIEWER,
  );
  const byId = Object.fromEntries(items.map((item) => [item.bookingId, item.hasUnread]));
  assert.deepEqual(byId, { a: false, b: true });
});

test('marks every chat closed except a confirmed one, no-show included', () => {
  const items = buildChatList(
    [
      makeRow({ bookingId: 'a', status: 'confirmed' }),
      makeRow({ bookingId: 'b', status: 'completed' }),
      makeRow({ bookingId: 'c', status: 'cancelled' }),
      makeRow({ bookingId: 'd', status: 'no_show' }),
    ],
    NONE,
    VIEWER,
  );
  const byId = Object.fromEntries(items.map((item) => [item.bookingId, item.isClosed]));
  assert.deepEqual(byId, { a: false, b: true, c: true, d: true });
});

function makeItem(bookingId: string, isClosed: boolean): ChatListItem {
  return {
    bookingId,
    partnerId: 'tutor',
    partnerName: 'Tia Tutor',
    status: isClosed ? 'completed' : 'confirmed',
    isClosed,
    lastLine: null,
    lastMessageAt: null,
    hasUnread: false,
  };
}

test('splits open chats from closed ones and keeps the order inside each group', () => {
  const items = [
    makeItem('a', false),
    makeItem('b', true),
    makeItem('c', false),
    makeItem('d', true),
    makeItem('e', false),
  ];
  const groups = splitChatList(items);
  assert.deepEqual(
    groups.active.map((item) => item.bookingId),
    ['a', 'c', 'e'],
  );
  assert.deepEqual(
    groups.closed.map((item) => item.bookingId),
    ['b', 'd'],
  );
});

test('a closed chat goes to the closed group whatever its activity', () => {
  const items = buildChatList(
    [
      makeRow({ bookingId: 'done', status: 'completed', createdAt: '2026-12-09T10:00:00+00:00' }),
      makeRow({ bookingId: 'live', status: 'confirmed', createdAt: '2026-12-01T10:00:00+00:00' }),
      makeRow({ bookingId: 'off', status: 'cancelled', createdAt: '2026-12-05T10:00:00+00:00' }),
    ],
    NONE,
    VIEWER,
  );
  const groups = splitChatList(items);
  assert.deepEqual(
    groups.active.map((item) => item.bookingId),
    ['live'],
  );
  assert.deepEqual(
    groups.closed.map((item) => item.bookingId),
    ['done', 'off'],
  );
});

test('a full, capped list splits without losing or adding a chat', () => {
  const items = Array.from({ length: CHAT_LIST_LIMIT }, (_, index) =>
    makeItem(`chat-${index}`, index % 3 === 0),
  );
  const { active, closed } = splitChatList(items);
  assert.equal(active.length + closed.length, CHAT_LIST_LIMIT);
  assert.equal(closed.length, 34);
  assert.deepEqual(
    [...active, ...closed].map((item) => item.bookingId).sort(),
    items.map((item) => item.bookingId).sort(),
  );
});

test('an empty list gives two empty groups', () => {
  assert.deepEqual(splitChatList([]), { active: [], closed: [] });
});
