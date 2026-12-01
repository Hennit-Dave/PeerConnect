import { trimField } from '@/lib/text/trim-field';

import { unmetPasswordRules } from './password-rules';

export type AuthFormInput = {
  email: string;
  password: string;
};

export type AuthFormErrors = {
  email?: string;
  password?: string;
};

export function validateEmailField(email: string): string | undefined {
  const trimmed = trimField(email);
  if (!trimmed) return 'Enter your email.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) return 'Enter a valid email address.';
  return undefined;
}

/**
 * The message shown under the sign-up email field. It appears from the first character,
 * hides once text follows the `@` (a domain is being typed), and comes back on blur or
 * submit (`isCommitted`) if the address is still not complete.
 */
export function liveEmailMessage(rawEmail: string, isCommitted: boolean): string | undefined {
  const email = trimField(rawEmail);
  const message = validateEmailField(email);
  if (!message) return undefined;
  if (!email) return isCommitted ? message : undefined;
  const at = email.indexOf('@');
  const hasDomainText = at >= 0 && email.length > at + 1;
  return hasDomainText && !isCommitted ? undefined : message;
}

/** Sign-in only needs something to send. Older passwords must still reach Supabase. */
export function validateSignInForm(input: AuthFormInput): AuthFormErrors {
  const errors: AuthFormErrors = {};
  const email = validateEmailField(input.email);
  if (email) errors.email = email;
  if (!trimField(input.password)) errors.password = 'Enter your password.';
  return errors;
}

/** The first unmet sign-up rule, or `undefined` when the password meets all of them. */
export function validatePasswordField(password: string): string | undefined {
  if (!trimField(password)) return 'Enter a password.';
  return unmetPasswordRules(password)[0]?.message;
}

export function validateSignUpForm(input: AuthFormInput): AuthFormErrors {
  const errors: AuthFormErrors = {};
  const email = validateEmailField(input.email);
  if (email) errors.email = email;
  const password = validatePasswordField(input.password);
  if (password) errors.password = password;
  return errors;
}

export type NewPasswordInput = {
  password: string;
  confirm: string;
};

export type NewPasswordErrors = {
  password?: string;
  confirm?: string;
};

/** Same password rules as sign-up, plus a matching confirmation. */
export function validateNewPassword(input: NewPasswordInput): NewPasswordErrors {
  const errors: NewPasswordErrors = {};
  const password = validatePasswordField(input.password);
  if (password) errors.password = password;
  const confirm = trimField(input.confirm);
  if (!confirm) {
    errors.confirm = 'Confirm your new password.';
  } else if (confirm !== trimField(input.password)) {
    errors.confirm = 'Passwords do not match.';
  }
  return errors;
}

export type EligibilityInput = {
  ageConfirmed: boolean;
  policyAccepted: boolean;
};

export type EligibilityErrors = {
  ageConfirmed?: string;
  policyAccepted?: string;
  form?: string;
};

export function validateEligibility(input: EligibilityInput): EligibilityErrors {
  const errors: EligibilityErrors = {};
  if (!input.ageConfirmed) {
    errors.ageConfirmed =
      'Confirm that you are 18 or older and currently enrolled as a college or university student.';
  }
  if (!input.policyAccepted) {
    errors.policyAccepted = 'Acknowledge the Guidelines & Policy to continue.';
  }
  return errors;
}
