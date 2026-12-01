import type { TextareaHTMLAttributes } from 'react';

type TextareaProps = TextareaHTMLAttributes<HTMLTextAreaElement> & {
  label: string;
  error?: string;
};

export function Textarea({ label, error, id, className = '', ...rest }: TextareaProps) {
  const inputId = id ?? rest.name;

  return (
    <label className="flex flex-col gap-1 text-sm text-on-surface" htmlFor={inputId}>
      <span className="font-semibold">{label}</span>
      <textarea
        id={inputId}
        className={`min-h-28 rounded-input border border-outline bg-surface-container-lowest px-3 py-2 text-base text-on-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:bg-surface-container-high ${className}`.trim()}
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
