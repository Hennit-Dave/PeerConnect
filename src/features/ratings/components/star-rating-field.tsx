import Star from 'lucide-react/icons/star';
import type { Ref } from 'react';

import { STAR_VALUES } from '../constants';
import { starsLabel } from '../schemas';

type StarRatingFieldProps = {
  value: number | null;
  error?: string;
  isDisabled: boolean;
  /** The first star, where focus starts and returns after a missing choice. */
  firstStarRef: Ref<HTMLInputElement>;
  onChange: (stars: number) => void;
};

/**
 * Five native radio buttons, so arrow keys, Tab and screen readers work as in any radio group.
 * A chosen star is filled and has a dark outline, and the choice is written out below (DS-08).
 */
export function StarRatingField({
  value,
  error,
  isDisabled,
  firstStarRef,
  onChange,
}: StarRatingFieldProps) {
  return (
    <div
      role="radiogroup"
      aria-labelledby="rating-stars-label"
      aria-describedby={error ? 'rating-stars-error' : undefined}
      aria-invalid={error ? true : undefined}
      aria-required="true"
      className="flex flex-col gap-1"
    >
      <span id="rating-stars-label" className="text-sm font-semibold text-on-surface">
        Your rating
      </span>
      <div className="flex">
        {STAR_VALUES.map((stars) => (
          <label
            key={stars}
            className="flex size-11 cursor-pointer items-center justify-center rounded-button transition-colors duration-instant ease-standard hover:bg-surface-container-high active:bg-surface-container-highest has-disabled:cursor-not-allowed has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-primary"
          >
            <input
              ref={stars === 1 ? firstStarRef : undefined}
              type="radio"
              name="stars"
              value={stars}
              checked={value === stars}
              disabled={isDisabled}
              onChange={() => onChange(stars)}
              className="sr-only"
            />
            <span className="sr-only">{starsLabel(stars)}</span>
            <Star
              aria-hidden="true"
              className={`size-8 ${
                value !== null && stars <= value
                  ? 'fill-warning text-warning-on-container'
                  : 'fill-none text-outline'
              }`}
            />
          </label>
        ))}
      </div>
      {error ? (
        <p id="rating-stars-error" role="alert" className="text-sm text-error-on-container">
          {error}
        </p>
      ) : (
        <p className="text-sm text-on-surface">
          {value === null ? 'Choose 1 to 5 stars' : starsLabel(value)}
        </p>
      )}
    </div>
  );
}
