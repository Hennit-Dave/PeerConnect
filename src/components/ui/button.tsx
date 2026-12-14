import type { ComponentProps } from 'react';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'outline' | 'danger';

type ButtonProps = ComponentProps<'button'> & {
  isPending?: boolean;
  variant?: ButtonVariant;
};

const BASE_CLASS =
  'inline-flex min-h-11 items-center justify-center gap-2 rounded-button px-4 font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:bg-surface-container-high disabled:text-on-surface-variant';

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary: 'bg-tertiary text-tertiary-on hover:brightness-95 active:scale-[0.98]',
  secondary: 'bg-secondary text-secondary-on hover:brightness-95 active:scale-[0.98]',
  ghost: 'bg-transparent text-primary hover:bg-surface-container-high active:scale-[0.98]',
  // L-21: dark text on red. The hover is lighter, not darker, so the text keeps its 4.5:1.
  danger: 'bg-error text-error-on hover:bg-error/90 active:scale-[0.98]',
  // DESIGN §9 secondary outline option — dark text on white for AA on Google and similar.
  outline:
    'border border-outline bg-surface-container-lowest text-on-surface hover:bg-surface-container-high active:scale-[0.98]',
};

export function buttonClassName(variant: ButtonVariant): string {
  return `${BASE_CLASS} ${VARIANT_CLASSES[variant]}`;
}

export function Button({
  isPending = false,
  variant = 'primary',
  disabled,
  className = '',
  children,
  type = 'button',
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || isPending}
      aria-busy={isPending}
      className={`${buttonClassName(variant)} ${className}`.trim()}
      {...rest}
    >
      {children}
    </button>
  );
}
