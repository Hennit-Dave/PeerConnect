/** Mirrors the materialization window (PRD §7). The database decides which slots exist (B-02). */
export const SLOT_WINDOW_DAYS = 14;
/** Every hour of the window. One tutor cannot have more open slots than this. */
export const MAX_SLOTS_IN_WINDOW = 336;
