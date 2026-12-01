import { trimField } from '@/lib/text/trim-field';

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

export function validatePasswordField(rawPassword: string): string | undefined {
  const password = trimField(rawPassword);
  if (!password) return 'Enter a password.';
  if (password.length < 8) return 'Use at least 8 characters.';
  return undefined;
}

export function validateAuthForm(input: AuthFormInput): AuthFormErrors {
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

/** Same password rule as sign-up, plus a matching confirmation. */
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
