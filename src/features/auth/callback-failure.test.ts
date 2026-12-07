import assert from 'node:assert/strict';
import test from 'node:test';

import { callbackFailurePath } from './callback-failure';
import { loginHref, parseLinkResult } from './login-view';

test('asks for a plain sign-in when this browser has no code verifier', () => {
  assert.equal(callbackFailurePath('pkce_code_verifier_not_found', '/'), '/login?notice=sign-in');
});

test('asks for a plain sign-in when a later flow replaced the code verifier', () => {
  assert.equal(callbackFailurePath('bad_code_verifier', '/requests'), '/login?notice=sign-in');
});

test('keeps the link error for a used, expired or missing code', () => {
  for (const code of ['flow_state_not_found', 'flow_state_expired', 'unexpected', undefined]) {
    assert.equal(callbackFailurePath(code, '/'), '/login?error=auth');
  }
});

test('keeps the link error for a password reset link, which needs a new link', () => {
  for (const next of ['/', '/requests']) {
    assert.equal(
      callbackFailurePath('pkce_code_verifier_not_found', loginHref('set-password', next)),
      '/login?error=auth',
    );
  }
});

test('reads what the callback reported from the /login query', () => {
  assert.equal(parseLinkResult('auth', undefined), 'link-error');
  assert.equal(parseLinkResult(undefined, 'sign-in'), 'sign-in');
  assert.equal(parseLinkResult(undefined, undefined), null);
  assert.equal(parseLinkResult('other', 'other'), null);
});
