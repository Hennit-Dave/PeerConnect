import assert from 'node:assert/strict';
import test from 'node:test';

import { autofillUpdates } from './autofill-sync';

test('changes nothing when the DOM matches state', () => {
  assert.deepEqual(
    autofillUpdates(
      { email: 'ada@example.test', password: 'Secret-1' },
      { email: 'ada@example.test', password: 'Secret-1' },
    ),
    {},
  );
});

test('picks up an email filled without an event', () => {
  assert.deepEqual(
    autofillUpdates({ email: 'ada@example.test', password: '' }, { email: '', password: '' }),
    {
      email: 'ada@example.test',
    },
  );
});

test('picks up a password filled without an event', () => {
  assert.deepEqual(
    autofillUpdates({ email: '', password: 'Secret-1' }, { email: '', password: '' }),
    {
      password: 'Secret-1',
    },
  );
});

test('picks up both fields at once', () => {
  assert.deepEqual(
    autofillUpdates(
      { email: 'ada@example.test', password: 'Secret-1' },
      { email: '', password: '' },
    ),
    { email: 'ada@example.test', password: 'Secret-1' },
  );
});

test('ignores a difference only in surrounding spaces, so the trim is not undone', () => {
  assert.deepEqual(
    autofillUpdates(
      { email: ' ada@example.test ', password: 'Secret-1 ' },
      { email: 'ada@example.test', password: 'Secret-1' },
    ),
    {},
  );
});

test('follows a field the DOM has emptied', () => {
  assert.deepEqual(
    autofillUpdates({ email: '', password: '' }, { email: 'ada@example.test', password: '' }),
    {
      email: '',
    },
  );
});

test('skips a field the form does not have', () => {
  assert.deepEqual(autofillUpdates({ email: null }, { email: 'ada@example.test' }), {});
});
