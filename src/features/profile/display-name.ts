export const UNNAMED_STUDENT = 'Unnamed student';

/** The name to show for a person, whose `full_name` may not be set yet. */
export function displayName(fullName: string | null): string {
  return fullName?.trim() || UNNAMED_STUDENT;
}
