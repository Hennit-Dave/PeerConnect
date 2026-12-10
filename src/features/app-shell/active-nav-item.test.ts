import assert from 'node:assert/strict';
import test from 'node:test';

import { activeNavItem } from './active-nav-item';

const VIEWER = '11111111-1111-4111-8111-111111111111';
const OTHER = '22222222-2222-4222-8222-222222222222';

test('marks Requests on the list, the new form, one request and its booking step', () => {
  for (const path of [
    '/requests',
    '/requests/new',
    `/requests/${OTHER}`,
    `/requests/${OTHER}/book`,
  ]) {
    assert.equal(activeNavItem(path, VIEWER), 'requests', path);
  }
});

test('marks Availability on the availability screen', () => {
  assert.equal(activeNavItem('/availability', VIEWER), 'availability');
});

test('marks Chat on the chat list and on one conversation', () => {
  // usePathname drops the query, so a conversation (`/chat?booking=<id>`) arrives as `/chat`.
  assert.equal(activeNavItem('/chat', VIEWER), 'chat');
});

test('marks Profile on the own profile and on profile editing', () => {
  assert.equal(activeNavItem(`/profile/${VIEWER}`, VIEWER), 'profile');
  assert.equal(activeNavItem('/profile/edit', VIEWER), 'profile');
});

test("marks nothing on another person's profile", () => {
  assert.equal(activeNavItem(`/profile/${OTHER}`, VIEWER), null);
});

test('marks Sessions on the list and on one booking', () => {
  for (const path of ['/bookings', `/bookings/${OTHER}`, `/bookings/${OTHER}/call`]) {
    assert.equal(activeNavItem(path, VIEWER), 'sessions', path);
  }
});

test('does not match a path that only starts with the same letters', () => {
  assert.equal(activeNavItem('/requests-archive', VIEWER), null);
  assert.equal(activeNavItem('/availability-help', VIEWER), null);
  assert.equal(activeNavItem('/bookingsx', VIEWER), null);
  assert.equal(activeNavItem('/chats', VIEWER), null);
  assert.equal(activeNavItem(`/chat/${OTHER}`, VIEWER), null);
  assert.equal(activeNavItem(`/profile/${VIEWER}-old`, VIEWER), null);
});
