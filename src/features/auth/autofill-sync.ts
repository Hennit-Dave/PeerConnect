/** A field's live DOM value, or null when the form has no such field. */
export type DomFieldValues = Readonly<Record<string, string | null>>;
export type StateFieldValues = Readonly<Record<string, string>>;

/**
 * Which fields a password manager changed without telling React: the live DOM value wins
 * wherever it differs from state. A difference only in leading or trailing spaces is not a
 * change, so this never undoes the trim that blur and submit apply. A missing field is
 * skipped; an empty DOM value is a real change (the field was cleared).
 */
export function autofillUpdates(
  dom: DomFieldValues,
  state: StateFieldValues,
): Record<string, string> {
  const updates: Record<string, string> = {};
  for (const [name, stateValue] of Object.entries(state)) {
    const domValue = dom[name];
    if (domValue === null || domValue === undefined) continue;
    if (domValue.trim() === stateValue.trim()) continue;
    updates[name] = domValue;
  }
  return updates;
}
