/**
 * Sign-up and set-new-password rules, defined once as data. The validators, the checklist
 * and the Create account button all read this list, so they cannot disagree (R-04).
 * The sets are ASCII on purpose: they match Supabase's `lower_upper_letters_digits_symbols`
 * requirement, so the browser never accepts a password the server will reject.
 * Sign-in does NOT use these rules: an older password must still reach Supabase.
 */
import { trimField } from '@/lib/text/trim-field';

export const PASSWORD_MIN_LENGTH = 8;

/** Every ASCII punctuation character. A space is not a special character. */
export const SPECIAL_CHARACTERS = '!"#$%&\'()*+,-./:;<=>?@[\\]^_`{|}~';

export type PasswordRuleId = 'lowercase' | 'uppercase' | 'number' | 'special' | 'length';

export type PasswordRule = {
  id: PasswordRuleId;
  message: string;
  isMet: (password: string) => boolean;
};

/** Order is the display order: length comes last. */
export const PASSWORD_RULES: readonly PasswordRule[] = [
  {
    id: 'lowercase',
    message: 'Password must contain a lowercase letter',
    isMet: (password) => /[a-z]/.test(password),
  },
  {
    id: 'uppercase',
    message: 'Password must contain an uppercase letter',
    isMet: (password) => /[A-Z]/.test(password),
  },
  {
    id: 'number',
    message: 'Password must contain a number',
    isMet: (password) => /[0-9]/.test(password),
  },
  {
    id: 'special',
    message: 'Password must contain a special character (#@>^)',
    isMet: (password) => [...password].some((char) => SPECIAL_CHARACTERS.includes(char)),
  },
  {
    id: 'length',
    message: `Minimum of ${PASSWORD_MIN_LENGTH} characters`,
    isMet: (password) => password.length >= PASSWORD_MIN_LENGTH,
  },
];

/** The rules a password does not meet yet, in display order. Judges the trimmed value. */
export function unmetPasswordRules(password: string): PasswordRule[] {
  const trimmed = trimField(password);
  return PASSWORD_RULES.filter((rule) => !rule.isMet(trimmed));
}

export function meetsPasswordRules(password: string): boolean {
  return unmetPasswordRules(password).length === 0;
}
