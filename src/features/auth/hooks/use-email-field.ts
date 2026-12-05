'use client';

import { useState } from 'react';

import { trimField } from '@/lib/text/trim-field';

import { liveEmailMessage, validateEmailField } from '../schemas';

/**
 * Email field state shared by sign-up and sign-in: the live "Enter a valid email address."
 * message (shown from the first character, hidden while a domain is typed, back on blur or
 * submit if still incomplete) and whether the trimmed value is a valid address.
 */
export function useEmailField() {
  const [email, setEmail] = useState('');
  // True after blur or a submit attempt: an incomplete address is explained again.
  const [isCommitted, setIsCommitted] = useState(false);

  function changeEmail(value: string) {
    setEmail(value);
    setIsCommitted(false);
  }

  function commitEmail(value: string) {
    setEmail(trimField(value));
    setIsCommitted(true);
  }

  return {
    email,
    emailMessage: liveEmailMessage(email, isCommitted),
    isEmailValid: !validateEmailField(email),
    changeEmail,
    commitEmail,
  };
}
