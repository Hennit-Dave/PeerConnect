import assert from 'node:assert/strict';
import test from 'node:test';

import { sessionLine } from './session-line';

const START = '2027-03-02T22:00:00Z';
const END = '2027-03-02T23:00:00Z';

test('the viewer is marked and read in their own zone', () => {
  const person = { fullName: 'Sam', isViewer: true, timeZone: 'America/Chicago' };
  assert.deepEqual(sessionLine(person, START, END, 'en-US'), {
    label: 'Sam (you)',
    detail: 'Tuesday, Mar 2, 4:00–5:00 PM, Central Time',
  });
});

test('the other person is labeled by name, in their zone', () => {
  const person = { fullName: 'Alex', isViewer: false, timeZone: 'Europe/London' };
  assert.deepEqual(sessionLine(person, START, END, 'en-US'), {
    label: 'Alex',
    detail: 'Tuesday, Mar 2, 10:00–11:00 PM, United Kingdom Time',
  });
});

test('a person with no stored zone or name gets UTC, the note and the fallback name', () => {
  const person = { fullName: null, isViewer: false, timeZone: null };
  assert.deepEqual(sessionLine(person, START, END, 'en-US'), {
    label: 'Unnamed student',
    detail: 'Tuesday, Mar 2, 10:00–11:00 PM, Coordinated Universal Time (time zone not shared yet)',
  });
});
