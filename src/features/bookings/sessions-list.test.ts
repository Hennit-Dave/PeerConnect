import assert from 'node:assert/strict';
import test from 'node:test';

import {
  buildSessionSections,
  sessionCardAction,
  sessionCardTime,
  sessionPeople,
  sessionRoleLabel,
  type SessionListItem,
} from './sessions-list';

const VIEWER = '11111111-1111-4111-8111-111111111111';
const OTHER = '22222222-2222-4222-8222-222222222222';

function item(overrides: Partial<SessionListItem> = {}): SessionListItem {
  return {
    id: 'b1',
    requestId: 'r1',
    status: 'confirmed',
    isTutor: false,
    otherName: 'Alex',
    description: 'Help with limits',
    subjects: [],
    scheduledStartUtc: '2026-12-14T17:00:00Z',
    scheduledEndUtc: '2026-12-14T18:00:00Z',
    rescheduleCount: 0,
    hasStarted: false,
    isRescheduleWindowOpen: true,
    ...overrides,
  };
}

const rows = (...ids: string[]) => ids.map((id) => ({ id }));

test('keeps the order each section was read in', () => {
  const sections = buildSessionSections(rows('u1', 'u2'), rows('p1', 'p2'));
  assert.deepEqual(sections.upcoming, rows('u1', 'u2'));
  assert.deepEqual(sections.past, rows('p1', 'p2'));
  assert.equal(sections.isUpcomingCapped, false);
  assert.equal(sections.isPastCapped, false);
});

test('a session that ended between the two reads shows once, under Past', () => {
  const sections = buildSessionSections(rows('u1', 'x'), rows('x', 'p1'));
  assert.deepEqual(sections.upcoming, rows('u1'));
  assert.deepEqual(sections.past, rows('x', 'p1'));
});

test('each section shows at most its limit and says when there were more', () => {
  const limits = { upcoming: 2, past: 1 };
  const sections = buildSessionSections(rows('u1', 'u2', 'u3'), rows('p1', 'p2'), limits);
  assert.deepEqual(sections.upcoming, rows('u1', 'u2'));
  assert.deepEqual(sections.past, rows('p1'));
  assert.equal(sections.isUpcomingCapped, true);
  assert.equal(sections.isPastCapped, true);
});

test('a section exactly at its limit is not capped', () => {
  const sections = buildSessionSections(rows('u1', 'u2'), rows(), { upcoming: 2, past: 1 });
  assert.equal(sections.isUpcomingCapped, false);
  assert.equal(sections.isPastCapped, false);
});

test('the role label says which side the viewer is on', () => {
  const requester = { id: VIEWER, fullName: 'Sam' };
  const tutor = { id: OTHER, fullName: 'Alex' };
  assert.deepEqual(sessionPeople(requester, tutor, VIEWER), { isTutor: false, otherName: 'Alex' });
  assert.deepEqual(sessionPeople(tutor, requester, VIEWER), { isTutor: true, otherName: 'Alex' });
  assert.equal(sessionRoleLabel(true), 'You are tutoring');
  assert.equal(sessionRoleLabel(false), 'You are getting help');
});

test('the other person without a name gets the fallback name', () => {
  const people = sessionPeople(
    { id: VIEWER, fullName: 'Sam' },
    { id: OTHER, fullName: null },
    VIEWER,
  );
  assert.equal(people.otherName, 'Unnamed student');
});

test('the card time is in the viewer zone, with the zone in plain words', () => {
  assert.deepEqual(sessionCardTime(item(), 'America/Los_Angeles', 'en-US'), {
    when: 'Monday, Dec 14, 9:00–10:00 AM',
    zoneName: 'Pacific Time',
  });
});

test('a session with no time yet says it is waiting', () => {
  const waiting = item({ scheduledStartUtc: null, scheduledEndUtc: null });
  assert.deepEqual(sessionCardTime(waiting, 'America/Los_Angeles', 'en-US'), {
    when: 'Waiting for a time',
    zoneName: null,
  });
});

test('a closed session that never had a time does not say it is waiting', () => {
  const cancelled = item({ status: 'cancelled', scheduledStartUtc: null, scheduledEndUtc: null });
  assert.deepEqual(sessionCardTime(cancelled, 'America/Los_Angeles', 'en-US'), {
    when: 'No time was set',
    zoneName: null,
  });
});

test('an open window offers Reschedule with the count left', () => {
  assert.deepEqual(sessionCardAction(item({ rescheduleCount: 1 }), 'upcoming'), {
    kind: 'reschedule',
    href: '/bookings/b1?reschedule=1',
    leftLabel: '1 reschedule left',
  });
  assert.equal(sessionCardAction(item(), 'upcoming')?.kind, 'reschedule');
});

test('the tutor gets the same Reschedule action as the requester', () => {
  assert.equal(sessionCardAction(item({ isTutor: true }), 'upcoming')?.kind, 'reschedule');
});

test('the limit used up reads "No reschedules left", with no action', () => {
  assert.deepEqual(sessionCardAction(item({ rescheduleCount: 2 }), 'upcoming'), {
    kind: 'note',
    text: 'No reschedules left',
  });
});

test('within an hour of the start it reads as too close, with no action', () => {
  assert.deepEqual(sessionCardAction(item({ isRescheduleWindowOpen: false }), 'upcoming'), {
    kind: 'note',
    text: 'Too close to the start to reschedule',
  });
});

test('a session in progress shows no reschedule line', () => {
  const started = item({ hasStarted: true, isRescheduleWindowOpen: false });
  assert.equal(sessionCardAction(started, 'upcoming'), null);
});

test('waiting for a time: the requester picks it, the tutor is told who does', () => {
  const waiting = item({ scheduledStartUtc: null, scheduledEndUtc: null });
  assert.deepEqual(sessionCardAction(waiting, 'upcoming'), {
    kind: 'pick_time',
    href: '/requests/r1/book',
  });
  assert.deepEqual(sessionCardAction({ ...waiting, isTutor: true }, 'upcoming'), {
    kind: 'note',
    text: 'The student picks a time',
  });
});

test('past cards show no reschedule line at all', () => {
  assert.equal(sessionCardAction(item(), 'past'), null);
  assert.equal(sessionCardAction(item({ status: 'completed', hasStarted: true }), 'past'), null);
  assert.equal(sessionCardAction(item({ status: 'cancelled' }), 'upcoming'), null);
});
