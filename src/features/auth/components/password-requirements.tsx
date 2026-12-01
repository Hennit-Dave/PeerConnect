import { trimField } from '@/lib/text/trim-field';

import { unmetPasswordRules } from '../password-rules';

type PasswordRequirementsProps = {
  /** Referenced by the password field's aria-describedby. */
  id: string;
  password: string;
};

/**
 * Lists only the rules the password does not meet yet, in the fixed order (length last).
 * Hidden while the field is empty; each rule disappears the moment it is met, and the
 * whole block disappears when all are met. The live region itself is always rendered so
 * screen readers hear the changes politely. A marker icon plus text means colour is never
 * the only signal.
 */
export function PasswordRequirements({ id, password }: PasswordRequirementsProps) {
  const unmet = trimField(password) ? unmetPasswordRules(password) : [];

  return (
    <div id={id} aria-live="polite">
      {unmet.length > 0 ? (
        <ul className="mt-2 flex flex-col gap-1 rounded-card bg-surface-container-low p-3 text-sm text-on-surface">
          {unmet.map((rule) => (
            <li key={rule.id} className="flex items-start gap-2">
              <svg
                viewBox="0 0 16 16"
                className="mt-0.5 size-4 shrink-0 text-on-surface-variant"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                aria-hidden="true"
                focusable="false"
              >
                <circle cx="8" cy="8" r="6.25" />
                <path d="M5.75 5.75l4.5 4.5M10.25 5.75l-4.5 4.5" />
              </svg>
              <span>{rule.message}</span>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
