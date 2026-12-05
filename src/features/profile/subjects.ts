export type SubjectRole = 'tutor' | 'seeking';

export type SubjectItem = {
  id: string;
  subjectId: string;
  name: string;
  normalizedName: string;
};

type SubjectRelation = {
  id: string;
  name: string;
  normalized_name: string;
};

export type UserSubjectRow = {
  id: string;
  role: SubjectRole;
  subject_id: string;
  subjects: SubjectRelation | SubjectRelation[] | null;
};

/** Unwraps the Supabase joined `subjects` relation once and filters rows by role (C-08). */
export function toSubjectItems(
  rows: readonly UserSubjectRow[] | undefined,
  role: SubjectRole,
): SubjectItem[] {
  if (!rows) return [];
  return rows
    .filter((row) => row.role === role)
    .map((row) => {
      const subject = Array.isArray(row.subjects) ? row.subjects[0] : row.subjects;
      return {
        id: row.id,
        subjectId: row.subject_id,
        name: subject?.name ?? 'Subject',
        normalizedName: subject?.normalized_name ?? '',
      };
    });
}
