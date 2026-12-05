import type { ComponentProps, MouseEvent } from 'react';

import { Button } from './button';

type PendingButtonProps = Omit<ComponentProps<typeof Button>, 'isPending' | 'disabled'> & {
  isPending: boolean;
};

const PENDING_CLASS =
  'aria-disabled:bg-surface-container-high aria-disabled:text-on-surface-variant aria-disabled:active:scale-100';

/**
 * A disabled button loses focus. This one stays focusable while its action runs, marks
 * itself with aria-disabled and ignores clicks, so a second click sends nothing (CS-05).
 */
export function PendingButton({ isPending, onClick, className = '', ...rest }: PendingButtonProps) {
  function handleClick(event: MouseEvent<HTMLButtonElement>) {
    if (isPending) {
      event.preventDefault();
      return;
    }
    onClick?.(event);
  }

  return (
    <Button
      {...rest}
      aria-disabled={isPending}
      aria-busy={isPending}
      onClick={handleClick}
      className={`${PENDING_CLASS} ${className}`.trim()}
    />
  );
}
