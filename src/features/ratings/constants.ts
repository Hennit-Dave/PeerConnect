/** PRD §11 and DB-17. Mirrors the database for display only; its checks have the last word. */
export const RATING_MAX_STARS = 5;
export const RATING_COMMENT_MAX_LENGTH = 1000;

export const STAR_VALUES = [1, 2, 3, 4, 5] as const;

/** `/bookings/[id]?rate=1` opens the rating dialog. The call room sends people there. */
export const RATE_PARAM = 'rate';

/** How long the thanks stays up before the dialog closes itself. */
export const RATING_THANKS_MS = 1800;
