'use client';

import { useState } from 'react';

import { meetsPasswordRules } from '../password-rules';

import { useEmailField } from './use-email-field';

/**
 * Live state for the sign-up form. The Create account button is enabled only while the
 * trimmed email is valid and every password rule is met, and this is recomputed on each
 * change so it flips on the keystroke that completes the last piece.
 */
export function useSignupFormState() {
  const emailField = useEmailField();
  const [password, setPassword] = useState('');

  return {
    ...emailField,
    password,
    setPassword,
    canSubmit: emailField.isEmailValid && meetsPasswordRules(password),
  };
}
