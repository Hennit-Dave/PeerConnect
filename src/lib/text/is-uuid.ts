const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Checks an id from a URL before it reaches a query, so a malformed one looks like a missing one. */
export function isUuid(value: string): boolean {
  return UUID_PATTERN.test(value);
}
