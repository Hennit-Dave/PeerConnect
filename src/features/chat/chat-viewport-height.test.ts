import assert from 'node:assert/strict';
import test from 'node:test';

import { chatViewportHeight } from './chat-viewport-height';

test('gives no height when the browser reports none', () => {
  assert.equal(chatViewportHeight({ visualHeight: undefined, layoutHeight: 844, scale: 1 }), null);
  assert.equal(chatViewportHeight({ visualHeight: 0, layoutHeight: 844, scale: 1 }), null);
  assert.equal(chatViewportHeight({ visualHeight: Number.NaN, layoutHeight: 844, scale: 1 }), null);
});

test('gives no height when the visible area fills the screen (no keyboard, or Android resized)', () => {
  assert.equal(chatViewportHeight({ visualHeight: 844, layoutHeight: 844, scale: 1 }), null);
  assert.equal(chatViewportHeight({ visualHeight: 500, layoutHeight: 500, scale: 1 }), null);
});

test('gives no height for a small gap such as a browser bar', () => {
  assert.equal(chatViewportHeight({ visualHeight: 790, layoutHeight: 844, scale: 1 }), null);
});

test('gives no height while the page is pinch-zoomed', () => {
  assert.equal(chatViewportHeight({ visualHeight: 422, layoutHeight: 844, scale: 2 }), null);
});

test('gives the visible height in whole pixels while a keyboard is up', () => {
  assert.equal(chatViewportHeight({ visualHeight: 507.6, layoutHeight: 844, scale: 1 }), '508px');
  assert.equal(chatViewportHeight({ visualHeight: 507.4, layoutHeight: 844, scale: 1 }), '507px');
});
