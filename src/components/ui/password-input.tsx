'use client';

import { useEffect, useRef, useState, type ComponentProps } from 'react';

import { Input } from './input';

type PasswordInputProps = Omit<ComponentProps<typeof Input>, 'type' | 'adornment' | 'value'> & {
  value: string;
};

function EyeIcon({ isCrossedOut }: { isCrossedOut: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className="size-5"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" />
      <circle cx="12" cy="12" r="3" />
      {isCrossedOut ? <path d="M4 4l16 16" /> : null}
    </svg>
  );
}

/**
 * Password field with a show/hide button. The button appears with the first character
 * and goes away, back to hidden text, when the field is emptied.
 *
 * The input is deliberately uncontrolled in the DOM: React would copy a controlled value
 * into the `value` attribute, which puts the password into the page's markup. Here the
 * password lives only in the input's `value` property and in the caller's state. The
 * `value` prop is used to show the button and to write changes back (clearing the field
 * after a submit, or trimming it on blur).
 */
export function PasswordInput({ value, ...rest }: PasswordInputProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const previousValue = useRef(value);
  const selection = useRef<{ start: number; end: number } | null>(null);
  const [isVisible, setIsVisible] = useState(false);
  const hasText = value.length > 0;

  // Emptying the field resets it to hidden. Adjusting state while rendering is the
  // supported way to derive state from props without an effect.
  if (!hasText && isVisible) setIsVisible(false);

  // Write caller-driven changes into the DOM. Skipped on mount so text a password
  // manager filled in before hydration is not wiped.
  useEffect(() => {
    if (previousValue.current === value) return;
    previousValue.current = value;
    const input = inputRef.current;
    if (input && input.value !== value) input.value = value;
  }, [value]);

  // Switching `type` can move the caret, and some browsers do it after effects have run,
  // so put it back now and once more on the next frame.
  useEffect(() => {
    const input = inputRef.current;
    const saved = selection.current;
    if (!input || !saved) return;
    selection.current = null;
    const restore = () => input.setSelectionRange(saved.start, saved.end);
    restore();
    const frame = requestAnimationFrame(restore);
    return () => cancelAnimationFrame(frame);
  }, [isVisible]);

  function toggle() {
    const input = inputRef.current;
    if (input && input.selectionStart !== null && input.selectionEnd !== null) {
      selection.current = { start: input.selectionStart, end: input.selectionEnd };
    }
    setIsVisible((current) => !current);
  }

  const label = isVisible ? 'Hide password' : 'Show password';

  return (
    <Input
      {...rest}
      ref={inputRef}
      type={isVisible ? 'text' : 'password'}
      adornment={
        hasText ? (
          <button
            type="button"
            aria-label={label}
            aria-pressed={isVisible}
            // Keep focus (and the caret) in the input when the button is clicked.
            onMouseDown={(event) => event.preventDefault()}
            onClick={toggle}
            className="inline-flex size-11 items-center justify-center rounded-input text-on-surface-variant hover:text-on-surface focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary"
          >
            <EyeIcon isCrossedOut={isVisible} />
          </button>
        ) : null
      }
    />
  );
}
