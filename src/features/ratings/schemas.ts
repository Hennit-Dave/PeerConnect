import { trimField } from '@/lib/text/trim-field';

import { RATING_COMMENT_MAX_LENGTH, RATING_MAX_STARS } from './constants';

export type RatingDraft = {
  stars: number | null;
  comment: string;
};

export type RatingInput = {
  stars: number;
  /** Null when the box was left empty. */
  comment: string | null;
};

export type RatingErrors = {
  stars?: string;
  comment?: string;
};

export type RatingParseResult =
  { ok: true; value: RatingInput } | { ok: false; errors: RatingErrors };

function isStarCount(stars: number | null): stars is number {
  return stars !== null && Number.isInteger(stars) && stars >= 1 && stars <= RATING_MAX_STARS;
}

/** Stars are required, the comment is optional. The database checks both again (SEC-12). */
export function parseRatingDraft({ stars, comment }: RatingDraft): RatingParseResult {
  const trimmed = trimField(comment);
  const errors: RatingErrors = {};

  if (trimmed.length > RATING_COMMENT_MAX_LENGTH) {
    errors.comment = 'Comments must be 1,000 characters or fewer.';
  }
  if (!isStarCount(stars)) {
    return { ok: false, errors: { ...errors, stars: 'Choose 1 to 5 stars.' } };
  }
  if (errors.comment) return { ok: false, errors };

  return { ok: true, value: { stars, comment: trimmed || null } };
}

/** The choice in words, so it never depends on colour alone (DS-08). */
export function starsLabel(stars: number): string {
  return `${stars} of ${RATING_MAX_STARS}`;
}
