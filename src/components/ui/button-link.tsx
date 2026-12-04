import Link from 'next/link';
import type { ComponentProps } from 'react';

import { buttonClassName, type ButtonVariant } from './button';

type ButtonLinkProps = ComponentProps<typeof Link> & {
  variant?: ButtonVariant;
};

/** A link that looks like a button, for moving to another screen. */
export function ButtonLink({ variant = 'primary', className = '', ...rest }: ButtonLinkProps) {
  return <Link className={`${buttonClassName(variant)} ${className}`.trim()} {...rest} />;
}
