'use client';

import { useState } from 'react';

import { trimField } from '@/lib/text/trim-field';

import { meetsPasswordRules } from '../password-rules';
import { liveEmailMessage, validateEmailField } from '../schemas';

/**
 * Live state for the sign-up form. The Create account button is enabled only while the
 * trimmed email is valid and every password rule is met, and this is recomputed on each
 * change so it flips on the keystroke that completes the last piece.
 */
export function useSignupFormState() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  // True after blur or a submit attempt: an incomplete address is explained again.
  const [isEmailCommitted, setIsEmailCommitted] = useState(false);

  const emailMessage = liveEmailMessage(email, isEmailCommitted);
  const canSubmit = !validateEmailField(email) && meetsPasswordRules(password);

  function changeEmail(value: string) {
    setEmail(value);
    setIsEmailCommitted(false);
  }

  function commitEmail(value: string) {
    setEmail(trimField(value));
    setIsEmailCommitted(true);
  }

  return { email, password, emailMessage, canSubmit, changeEmail, commitEmail, setPassword };
}
