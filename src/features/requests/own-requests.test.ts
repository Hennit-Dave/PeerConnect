import assert from 'node:assert/strict';
import test from 'node:test';

import { mergeOwnRequests } from './own-requests';

const item = (id: string, createdAt: string) => ({ id, createdAt });

test('merges both lists newest first', () => {
  const open = [item('o2', '2026-12-16T10:00:00Z'), item('o1', '2026-12-14T10:00:00Z')];
  const live = [item('c1', '2026-12-15T10:00:00Z')];
  assert.deepEqual(
    mergeOwnRequests(open, live, 10).map((r) => r.id),
    ['o2', 'c1', 'o1'],
  );
});

test('cuts to the limit after merging, so the newest of either list are kept', () => {
  const open = [item('o1', '2026-12-01T10:00:00Z')];
  const live = Array.from({ length: 10 }, (_, i) =>
    item(`c${i}`, `2026-12-${String(i + 2).padStart(2, '0')}T10:00:00Z`),
  );
  const merged = mergeOwnRequests(open, live, 10);
  assert.equal(merged.length, 10);
  assert.equal(merged[0]?.id, 'c9');
  assert.ok(!merged.some((r) => r.id === 'o1'), 'the oldest falls off, not a newer one');
});

test('a live request is not hidden by a full page of open ones that are older', () => {
  const open = Array.from({ length: 10 }, (_, i) =>
    item(`o${i}`, `2026-11-${String(i + 10).padStart(2, '0')}T10:00:00Z`),
  );
  const live = [item('c1', '2026-12-16T10:00:00Z')];
  assert.equal(mergeOwnRequests(open, live, 10)[0]?.id, 'c1');
});

test('equal times order by id, the same way every time', () => {
  const at = '2026-12-16T10:00:00Z';
  const a = mergeOwnRequests([item('a', at)], [item('b', at)], 10).map((r) => r.id);
  const b = mergeOwnRequests([item('b', at)], [item('a', at)], 10).map((r) => r.id);
  assert.deepEqual(a, ['b', 'a']);
  assert.deepEqual(b, a);
});

test('a request in both lists appears once', () => {
  const both = item('x', '2026-12-16T10:00:00Z');
  assert.deepEqual(
    mergeOwnRequests([both], [both], 10).map((r) => r.id),
    ['x'],
  );
});

test('nothing in, nothing out', () => {
  assert.deepEqual(mergeOwnRequests([], [], 10), []);
  assert.deepEqual(mergeOwnRequests([item('o', '2026-12-16T10:00:00Z')], [], 0), []);
});
