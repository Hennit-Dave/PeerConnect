import { createClient } from '@/lib/supabase/browser';

import { REQUEST_PAGE_SIZE } from './constants';
import { toRequestUserMessage } from './error-messages';

export type RequestSubjectTag = {
  id: string;
  name: string;
  normalizedName: string;
};

export type OpenRequestListItem = {
  id: string;
  description: string;
  createdAt: string;
  expiresAt: string;
  requesterAvgRating: number | null;
  requesterRatingCount: number;
  subjects: RequestSubjectTag[];
};

type RawSubject = {
  id: string;
  name: string;
  normalized_name: string;
};

type RawRequestSubject = {
  subjects: RawSubject | RawSubject[] | null;
};

type RawProfile = {
  avg_rating: number | null;
  rating_count: number;
};

type RawOpenRequestRow = {
  id: string;
  description: string;
  created_at: string;
  expires_at: string;
  profiles: RawProfile | RawProfile[] | null;
  request_subjects: RawRequestSubject[] | null;
};

function unwrapOne<T>(value: T | T[] | null | undefined): T | null {
  if (!value) return null;
  return Array.isArray(value) ? (value[0] ?? null) : value;
}

function mapOpenRequestRow(row: RawOpenRequestRow): OpenRequestListItem {
  const profile = unwrapOne(row.profiles);
  const subjects: RequestSubjectTag[] = [];
  for (const rs of row.request_subjects ?? []) {
    const subject = unwrapOne(rs.subjects);
    if (subject) {
      subjects.push({
        id: subject.id,
        name: subject.name,
        normalizedName: subject.normalized_name,
      });
    }
  }
  return {
    id: row.id,
    description: row.description,
    createdAt: row.created_at,
    expiresAt: row.expires_at,
    requesterAvgRating: profile?.avg_rating ?? null,
    requesterRatingCount: profile?.rating_count ?? 0,
    subjects,
  };
}

export type ListOpenRequestsParams = {
  viewerId: string;
  subjectNormalized?: string;
  cursorCreatedAt?: string;
  limit?: number;
};

/**
 * Shared browse query for `/requests` (PRD §5, N-08).
 * Always excludes the viewer's own requests; blocks, suspended requesters, and expired
 * requests are excluded by RLS on `public.requests`.
 */
export async function listOpenRequests({
  viewerId,
  subjectNormalized,
  cursorCreatedAt,
  limit = REQUEST_PAGE_SIZE,
}: ListOpenRequestsParams): Promise<OpenRequestListItem[]> {
  const supabase = createClient();

  const selectColumns = subjectNormalized
    ? 'id, description, created_at, expires_at, profiles!requests_requester_id_fkey(avg_rating, rating_count), request_subjects(subjects(id, name, normalized_name)), filter_rs:request_subjects!inner(subjects!inner(normalized_name))'
    : 'id, description, created_at, expires_at, profiles!requests_requester_id_fkey(avg_rating, rating_count), request_subjects(subjects(id, name, normalized_name))';

  let query = supabase
    .from('requests')
    .select(selectColumns)
    .eq('status', 'open')
    .neq('requester_id', viewerId)
    .order('created_at', { ascending: false })
    .limit(limit);

  if (subjectNormalized) {
    query = query.eq('filter_rs.subjects.normalized_name', subjectNormalized);
  }
  if (cursorCreatedAt) {
    query = query.lt('created_at', cursorCreatedAt);
  }

  const { data, error } = await query;
  if (error) throw new Error(toRequestUserMessage(error.message));

  const rows = (data ?? []) as unknown as RawOpenRequestRow[];
  return rows.map(mapOpenRequestRow);
}
