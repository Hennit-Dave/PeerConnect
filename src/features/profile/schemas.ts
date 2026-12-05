import { trimField } from '@/lib/text/trim-field';

import { BIO_MAX_LENGTH, NAME_MAX_LENGTH } from './constants';

export type ProfileFormInput = {
  fullName: string;
  schoolName: string;
  bio: string;
};

export type ProfileFormErrors = {
  fullName?: string;
  schoolName?: string;
  bio?: string;
};

export function validateProfileForm(input: ProfileFormInput): ProfileFormErrors {
  const errors: ProfileFormErrors = {};
  const fullName = trimField(input.fullName);
  const schoolName = trimField(input.schoolName);
  const bio = trimField(input.bio);

  if (!fullName) {
    errors.fullName = 'Enter your name.';
  } else if (fullName.length > NAME_MAX_LENGTH) {
    errors.fullName = `Keep your name under ${NAME_MAX_LENGTH} characters.`;
  }

  if (schoolName.length > NAME_MAX_LENGTH) {
    errors.schoolName = `Keep the school name under ${NAME_MAX_LENGTH} characters.`;
  }

  if (bio.length > BIO_MAX_LENGTH) {
    errors.bio = `Keep your bio under ${BIO_MAX_LENGTH} characters.`;
  }

  return errors;
}

export function normalizeSubjectName(value: string): string {
  return trimField(value).toLowerCase();
}
