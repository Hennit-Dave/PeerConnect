'use client';

import { useCallback, useEffect, useRef } from 'react';

import { autofillUpdates } from '../autofill-sync';

export type AutofillField = { value: string; set: (value: string) => void };

// iOS Safari can fill saved details before hydration or a moment after it, without an
// input event, so the form looks again a few times after it mounts.
const RECHECK_DELAYS_MS = [100, 300, 1000] as const;

/**
 * Keeps form state in step with text a password manager put into the fields without an
 * event React sees. It only reads the DOM and calls the setters; it never writes into a
 * field, so the caret and a manager's fill are left alone. Returns a ref for the `<form>`.
 *
 * Reads happen on mount, at the delays above, on `pageshow`, when the tab becomes visible,
 * and on `focusin`, `input` and `change` inside the form.
 */
export function useAutofillSync(fields: Readonly<Record<string, AutofillField>>) {
  const fieldsRef = useRef(fields);
  useEffect(() => {
    fieldsRef.current = fields;
  });

  return useCallback((form: HTMLFormElement | null) => {
    if (!form) return;

    function sync() {
      if (!form) return;
      const current = fieldsRef.current;
      const dom: Record<string, string | null> = {};
      const state: Record<string, string> = {};
      for (const [name, field] of Object.entries(current)) {
        const element = form.elements.namedItem(name);
        dom[name] = element instanceof HTMLInputElement ? element.value : null;
        state[name] = field.value;
      }
      for (const [name, value] of Object.entries(autofillUpdates(dom, state))) {
        current[name]?.set(value);
      }
    }

    function syncWhenVisible() {
      if (document.visibilityState === 'visible') sync();
    }

    sync();
    const timers = RECHECK_DELAYS_MS.map((delay) => window.setTimeout(sync, delay));
    const formEvents = ['focusin', 'input', 'change'] as const;
    formEvents.forEach((type) => form.addEventListener(type, sync));
    window.addEventListener('pageshow', sync);
    document.addEventListener('visibilitychange', syncWhenVisible);

    return () => {
      timers.forEach((timer) => window.clearTimeout(timer));
      formEvents.forEach((type) => form.removeEventListener(type, sync));
      window.removeEventListener('pageshow', sync);
      document.removeEventListener('visibilitychange', syncWhenVisible);
    };
  }, []);
}
