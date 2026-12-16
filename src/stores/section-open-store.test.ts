import assert from 'node:assert/strict';
import { test } from 'node:test';

import { isSectionOpen, toggleSection, useSectionOpenStore } from './section-open-store';

test('an untouched group follows its default', () => {
  assert.equal(isSectionOpen({}, 'sessions-upcoming', true), true);
  assert.equal(isSectionOpen({}, 'sessions-past', false), false);
});

test('toggling an untouched group flips it from its default', () => {
  assert.deepEqual(toggleSection({}, 'sessions-past', false), { 'sessions-past': true });
  assert.deepEqual(toggleSection({}, 'chats-active', true), { 'chats-active': false });
});

test('a remembered choice wins over the default', () => {
  assert.equal(isSectionOpen({ 'chats-closed': true }, 'chats-closed', false), true);
  assert.equal(isSectionOpen({ 'requests-own': false }, 'requests-own', true), false);
});

test('toggling twice gets back to the start, and other groups are untouched', () => {
  const start = { 'sessions-upcoming': false };
  const once = toggleSection(start, 'chats-closed', false);
  const twice = toggleSection(once, 'chats-closed', false);
  assert.equal(isSectionOpen(twice, 'chats-closed', false), false);
  assert.equal(isSectionOpen(twice, 'sessions-upcoming', true), false);
  assert.deepEqual(start, { 'sessions-upcoming': false });
});

test('the store remembers a toggle and reset forgets every choice', () => {
  const store = useSectionOpenStore;
  store.getState().reset();
  store.getState().toggle('sessions-past', false);
  assert.equal(isSectionOpen(store.getState().openState, 'sessions-past', false), true);
  store.getState().reset();
  assert.deepEqual(store.getState().openState, {});
});
