import type { ComponentProps, ReactNode } from 'react';

import { trimField } from '@/lib/text/trim-field';

import { Textarea } from './textarea';

type CountedTextareaProps = Omit<ComponentProps<typeof Textarea>, 'value' | 'aria-describedby'> & {
  id: string;
  value: string;
  maxLength: number;
  /** One short line under the box, beside the count. */
  note: ReactNode;
};

/**
 * A textarea with a note and a live count under it. The limit is not set on the box itself, so
 * pasted text is never cut off silently: the form says it is too long instead.
 */
export function CountedTextarea({ id, value, maxLength, note, ...rest }: CountedTextareaProps) {
  return (
    <div className="flex flex-col gap-1">
      <Textarea id={id} value={value} aria-describedby={`${id}-note ${id}-count`} {...rest} />
      <div className="flex gap-3 text-xs text-on-surface">
        <p id={`${id}-note`} className="min-w-0 flex-1 wrap-anywhere">
          {note}
        </p>
        <p id={`${id}-count`} className="shrink-0">
          {trimField(value).length}/{maxLength}
          <span className="sr-only"> characters</span>
        </p>
      </div>
    </div>
  );
}
