import type {
  OpenRequestListItem,
  OwnRequestListItem,
  RawOpenRequestRow,
  RawOwnRequestRow,
  RawRequestSubject,
  RequestSubjectTag,
} from './types';

export function unwrapOne<T>(value: T | T[] | null | undefined): T | null {
  if (!value) return null;
  return Array.isArray(value) ? (value[0] ?? null) : value;
}

export function mapSubjectTags(
  requestSubjects: RawRequestSubject[] | null | undefined,
): RequestSubjectTag[] {
  const subjects: RequestSubjectTag[] = [];
  for (const rs of requestSubjects ?? []) {
    const subject = unwrapOne(rs.subjects);
    if (subject) {
      subjects.push({
        id: subject.id,
        name: subject.name,
        normalizedName: subject.normalized_name,
      });
    }
  }
  return subjects;
}

export function mapOpenRequestRow(row: RawOpenRequestRow): OpenRequestListItem {
  const profile = unwrapOne(row.profiles);
  return {
    id: row.id,
    description: row.description,
    createdAt: row.created_at,
    expiresAt: row.expires_at,
    requesterAvgRating: profile?.avg_rating ?? null,
    requesterRatingCount: profile?.rating_count ?? 0,
    subjects: mapSubjectTags(row.request_subjects),
  };
}

export function mapOwnRequestRow(row: RawOwnRequestRow): OwnRequestListItem {
  return {
    id: row.id,
    description: row.description,
    status: row.status,
    createdAt: row.created_at,
    expiresAt: row.expires_at,
    subjects: mapSubjectTags(row.request_subjects),
  };
}
