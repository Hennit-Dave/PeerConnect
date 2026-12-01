import type { ComponentProps, ReactNode } from 'react';

type InputProps = ComponentProps<'input'> & {
  label: string;
  error?: string;
  /** Content placed inside the field at the right, such as a show/hide button. */
  adornment?: ReactNode;
};

/**
 * The label wraps only its own text. The error and any adornment sit outside it and are
 * linked with aria-describedby, so the field's accessible name is just its label.
 */
export function Input({
  label,
  error,
  adornment,
  id,
  className = '',
  'aria-describedby': describedBy,
  ...rest
}: InputProps) {
  const inputId = id ?? rest.name;
  const errorId = `${inputId}-error`;
  const describedByIds = [error ? errorId : undefined, describedBy].filter(Boolean).join(' ');

  return (
    <div className="flex flex-col gap-1 text-sm text-on-surface">
      <label className="font-semibold" htmlFor={inputId}>
        {label}
      </label>
      <div className="relative">
        <input
          id={inputId}
          className={`min-h-11 w-full rounded-input border border-outline bg-surface-container-lowest px-3 text-base text-on-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:bg-surface-container-high ${adornment ? 'pr-12' : ''} ${className}`.trim()}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedByIds || undefined}
          {...rest}
        />
        {adornment ? (
          <div className="absolute inset-y-0 right-0 flex items-center">{adornment}</div>
        ) : null}
      </div>
      {error ? (
        <span id={errorId} className="text-sm text-error-on-container" role="alert">
          {error}
        </span>
      ) : null}
    </div>
  );
}
