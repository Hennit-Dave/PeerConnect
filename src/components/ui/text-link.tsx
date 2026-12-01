import Link from 'next/link';
import type { ComponentProps } from 'react';

type TextLinkProps = ComponentProps<typeof Link> & {
  weight?: 'normal' | 'semibold';
};

export function TextLink({
  weight = 'semibold',
  className = '',
  children,
  ...rest
}: TextLinkProps) {
  const weightClass = weight === 'semibold' ? 'font-semibold' : 'font-normal';

  return (
    <Link
      className={`inline-flex min-h-11 items-center text-primary underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${weightClass} ${className}`.trim()}
      {...rest}
    >
      {children}
    </Link>
  );
}
