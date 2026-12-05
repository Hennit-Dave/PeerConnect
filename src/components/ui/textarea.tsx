import type { ComponentProps } from 'react';

type TextareaProps = ComponentProps<'textarea'> & {
  label: string;
  error?: string;
};

/** The label wraps only its own text; the error is linked with aria-describedby. */
export function Textarea({
  label,
  error,
  id,
  className = '',
  'aria-describedby': describedBy,
  ...rest
}: TextareaProps) {
  const inputId = id ?? rest.name;
  const errorId = `${inputId}-error`;
  const describedByIds = [error ? errorId : undefined, describedBy].filter(Boolean).join(' ');

  return (
    <div className="flex flex-col gap-1 text-sm text-on-surface">
      <label className="font-semibold" htmlFor={inputId}>
        {label}
      </label>
      <textarea
        id={inputId}
        className={`min-h-28 w-full rounded-input border border-outline bg-surface-container-lowest px-3 py-2 text-base text-on-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:bg-surface-container-high ${className}`.trim()}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedByIds || undefined}
        {...rest}
      />
      {error ? (
        <span id={errorId} className="text-sm text-error-on-container" role="alert">
          {error}
        </span>
      ) : null}
    </div>
  );
}
