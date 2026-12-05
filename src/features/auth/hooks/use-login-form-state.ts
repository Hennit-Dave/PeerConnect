'use client';

import { useState } from 'react';

import { validateSignInForm } from '../schemas';

import { useEmailField } from './use-email-field';

/**
 * Live state for the sign-in form. Sign in is enabled while the trimmed email is valid and
 * the trimmed password is not empty. It does not apply the sign-up password rules: an older
 * account's password must still reach Supabase.
 */
export function useLoginFormState() {
  const emailField = useEmailField();
  const [password, setPassword] = useState('');

  const errors = validateSignInForm({ email: emailField.email, password });

  return { ...emailField, password, setPassword, canSubmit: Object.keys(errors).length === 0 };
}
