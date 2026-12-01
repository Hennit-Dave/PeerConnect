import type { InputHTMLAttributes } from 'react';

type InputProps = InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  error?: string;
};

export function Input({ label, error, id, className = '', ...rest }: InputProps) {
  const inputId = id ?? rest.name;

  return (
    <label className="flex flex-col gap-1 text-sm text-on-surface" htmlFor={inputId}>
      <span className="font-semibold">{label}</span>
      <input
        id={inputId}
        className={`min-h-11 rounded-input border border-outline bg-surface-container-lowest px-3 text-base text-on-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:bg-surface-container-high ${className}`.trim()}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${inputId}-error` : undefined}
        {...rest}
      />
      {error ? (
        <span id={`${inputId}-error`} className="text-sm text-error" role="alert">
          {error}
        </span>
      ) : null}
    </label>
  );
}
