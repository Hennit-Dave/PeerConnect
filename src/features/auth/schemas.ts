export type AuthFormInput = {
  email: string;
  password: string;
};

export type AuthFormErrors = {
  email?: string;
  password?: string;
};

export function validateAuthForm(input: AuthFormInput): AuthFormErrors {
  const errors: AuthFormErrors = {};
  const email = input.email.trim();
  if (!email) {
    errors.email = 'Enter your email.';
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.email = 'Enter a valid email address.';
  }

  if (!input.password) {
    errors.password = 'Enter a password.';
  } else if (input.password.length < 8) {
    errors.password = 'Use at least 8 characters.';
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
