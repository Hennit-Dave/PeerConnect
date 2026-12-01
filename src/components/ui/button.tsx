import type { ButtonHTMLAttributes } from 'react';

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  isPending?: boolean;
  variant?: 'primary' | 'secondary' | 'ghost' | 'outline';
};

export function Button({
  isPending = false,
  variant = 'primary',
  disabled,
  className = '',
  children,
  type = 'button',
  ...rest
}: ButtonProps) {
  const base =
    'inline-flex min-h-11 items-center justify-center gap-2 rounded-button px-4 font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:bg-surface-container-high disabled:text-on-surface-variant';

  const variants: Record<NonNullable<ButtonProps['variant']>, string> = {
    primary: 'bg-tertiary text-tertiary-on hover:brightness-95 active:scale-[0.98]',
    secondary:
      'bg-secondary text-secondary-on hover:brightness-95 active:scale-[0.98]',
    ghost:
      'bg-transparent text-primary hover:bg-surface-container-high active:scale-[0.98]',
    // DESIGN §9 secondary outline option — dark text on white for AA on Google and similar.
    outline:
      'border border-outline bg-surface-container-lowest text-on-surface hover:bg-surface-container-high active:scale-[0.98]',
  };

  return (
    <button
      type={type}
      disabled={disabled || isPending}
      aria-busy={isPending}
      className={`${base} ${variants[variant]} ${className}`.trim()}
      {...rest}
    >
      {children}
    </button>
  );
}
