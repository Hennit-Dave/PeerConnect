/** The part of a TanStack Query cache event this file reads. Query and mutation events fit it. */
type CacheEvent = {
  type: string;
  action?: { type: string; manual?: boolean };
};

/**
 * True when the database has just answered, with data or with an error. Row-level security gives
 * a suspended person empty reads and no error, so a successful answer counts too.
 */
export function isServerAnswer({ type, action }: CacheEvent): boolean {
  if (type !== 'updated' || !action) return false;
  // `manual` is setQueryData: the app wrote to its own cache and asked nobody.
  return action.type === 'error' || (action.type === 'success' && !action.manual);
}

/**
 * Decides from the viewer's own profile row alone. A signed-in person can always read it, unless
 * they are suspended: then the read works and comes back empty. A refused write (42501) is not
 * proof by itself, because a block gives the same code.
 */
export function isSuspended(ownProfile: object | null | undefined, wasAtLoad: boolean): boolean {
  return ownProfile === undefined ? wasAtLoad : ownProfile === null;
}
