import type { InputHTMLAttributes } from 'react';

type CheckboxProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> & {
  label: string;
  error?: string;
};

export function Checkbox({ label, error, id, className = '', ...rest }: CheckboxProps) {
  const inputId = id ?? rest.name;

  return (
    <div className="flex flex-col gap-1">
      <label className="flex min-h-11 items-start gap-3 text-sm text-on-surface" htmlFor={inputId}>
        <input
          id={inputId}
          type="checkbox"
          className={`mt-1 size-5 shrink-0 rounded border-outline text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${className}`.trim()}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${inputId}-error` : undefined}
          {...rest}
        />
        <span>{label}</span>
      </label>
      {error ? (
        <span id={`${inputId}-error`} className="text-sm text-error-on-container" role="alert">
          {error}
        </span>
      ) : null}
    </div>
  );
}
