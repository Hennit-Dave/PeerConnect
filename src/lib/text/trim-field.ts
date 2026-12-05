import type { FocusEvent } from 'react';

/**
 * The one place text-field input is trimmed (R-04). Every text field uses it at three
 * points: when it loses focus, in its validator, and in the value sent to Supabase.
 * Passwords use it too, on purpose: sign-up, sign-in and set-new-password all share it,
 * so they always agree. To stop trimming passwords, change the password call sites only.
 */
export function trimField(value: string): string {
  return value.trim();
}

/** `onBlur` handler that replaces the field's value with its trimmed form. */
export function trimOnBlur(setValue: (value: string) => void) {
  return (event: FocusEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const trimmed = trimField(event.target.value);
    if (trimmed !== event.target.value) setValue(trimmed);
  };
}
