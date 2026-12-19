import { createClient } from '@/lib/supabase/browser';
import { isUuid } from '@/lib/text/is-uuid';

import { OWN_REQUESTS_LIMIT, REQUEST_PAGE_SIZE } from './constants';
import { toRequestUserMessage } from './error-messages';
import { mapOpenRequestRow, mapOwnRequestRow, mapSubjectTags, unwrapOne } from './mappers';
import { mergeOwnRequests } from './own-requests';
import { parsePreferredTimesJson } from './schemas';
import type {
  OpenRequestListItem,
  OwnRequestListItem,
  RawBooking,
  RequestDetail,
  RequestViewerBooking,
} from './types';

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

  if (subjectNormalized) {
    let filteredQuery = supabase
      .from('requests')
      .select(
        'id, description, created_at, expires_at, profiles!requests_requester_id_fkey(avg_rating, rating_count), request_subjects(subjects(id, name, normalized_name)), filter_rs:request_subjects!inner(subjects!inner(normalized_name))',
      )
      .eq('status', 'open')
      .neq('requester_id', viewerId)
      .eq('filter_rs.subjects.normalized_name', subjectNormalized)
      .order('created_at', { ascending: false })
      .limit(limit);

    if (cursorCreatedAt) {
      filteredQuery = filteredQuery.lt('created_at', cursorCreatedAt);
    }

    const { data, error } = await filteredQuery;
    if (error) throw new Error(toRequestUserMessage(error.message));
    return (data ?? []).map(mapOpenRequestRow);
  }

  let unfilteredQuery = supabase
    .from('requests')
    .select(
      'id, description, created_at, expires_at, profiles!requests_requester_id_fkey(avg_rating, rating_count), request_subjects(subjects(id, name, normalized_name))',
    )
    .eq('status', 'open')
    .neq('requester_id', viewerId)
    .order('created_at', { ascending: false })
    .limit(limit);

  if (cursorCreatedAt) {
    unfilteredQuery = unfilteredQuery.lt('created_at', cursorCreatedAt);
  }

  const { data, error } = await unfilteredQuery;
  if (error) throw new Error(toRequestUserMessage(error.message));
  return (data ?? []).map(mapOpenRequestRow);
}

const OWN_REQUEST_COLUMNS =
  'id, description, status, created_at, expires_at, request_subjects(subjects(id, name, normalized_name))';

/**
 * The viewer's own requests that still need them on `/requests` (2026-12-04 decision; PRD §5,
 * R-11). Never mixed into `listOpenRequests`. A claimed request stays `claimed` forever (R-02), so
 * it is listed only while its session is still `confirmed`; a finished one lives in Sessions under
 * Past. Two capped queries, merged and cut, so finished sessions can never push a live request out
 * of the cap.
 */
export async function listOwnRequests(viewerId: string): Promise<OwnRequestListItem[]> {
  const supabase = createClient();
  const [openResult, liveResult] = await Promise.all([
    supabase
      .from('requests')
      .select(OWN_REQUEST_COLUMNS)
      .eq('requester_id', viewerId)
      .eq('status', 'open')
      .order('created_at', { ascending: false })
      .limit(OWN_REQUESTS_LIMIT),
    supabase
      .from('requests')
      .select(`${OWN_REQUEST_COLUMNS}, bookings!inner(status)`)
      .eq('requester_id', viewerId)
      .eq('status', 'claimed')
      .eq('bookings.status', 'confirmed')
      .order('created_at', { ascending: false })
      .limit(OWN_REQUESTS_LIMIT),
  ]);

  if (openResult.error) throw new Error(toRequestUserMessage(openResult.error.message));
  if (liveResult.error) throw new Error(toRequestUserMessage(liveResult.error.message));

  return mergeOwnRequests(
    openResult.data.map(mapOwnRequestRow),
    liveResult.data.map(mapOwnRequestRow),
    OWN_REQUESTS_LIMIT,
  );
}

export type GetRequestDetailParams = {
  requestId: string;
  viewerId: string;
};

/**
 * Shared detail query for `/requests/[id]` (PRD §6, N-08).
 * Visibility is decided entirely by RLS on `requests` and `bookings`; returns `null`
 * whenever no row is visible so blocked, suspended, expired, and missing rows look identical.
 */
export async function getRequestDetail({
  requestId,
  viewerId,
}: GetRequestDetailParams): Promise<RequestDetail | null> {
  if (!isUuid(requestId) || !isUuid(viewerId)) return null;

  const supabase = createClient();
  const { data, error } = await supabase
    .from('requests')
    .select(
      'id, requester_id, description, status, preferred_times, created_at, expires_at, profiles!requests_requester_id_fkey(avg_rating, rating_count), request_subjects(subjects(id, name, normalized_name)), bookings(id, tutor_id, requester_id, status, scheduled_start_utc, scheduled_end_utc)',
    )
    .eq('id', requestId)
    .maybeSingle();

  if (error) throw new Error(toRequestUserMessage(error.message));
  if (!data) return null;

  const profile = unwrapOne(data.profiles);
  const rawBooking: RawBooking | null = unwrapOne(data.bookings);
  const booking: RequestViewerBooking | null =
    rawBooking && (rawBooking.requester_id === viewerId || rawBooking.tutor_id === viewerId)
      ? {
          id: rawBooking.id,
          tutorId: rawBooking.tutor_id,
          requesterId: rawBooking.requester_id,
          status: rawBooking.status,
          scheduledStartUtc: rawBooking.scheduled_start_utc,
          scheduledEndUtc: rawBooking.scheduled_end_utc,
        }
      : null;

  return {
    id: data.id,
    requesterId: data.requester_id,
    description: data.description,
    status: data.status,
    preferredTimes: parsePreferredTimesJson(data.preferred_times),
    createdAt: data.created_at,
    expiresAt: data.expires_at,
    requesterAvgRating: profile?.avg_rating ?? null,
    requesterRatingCount: profile?.rating_count ?? 0,
    subjects: mapSubjectTags(data.request_subjects),
    booking,
  };
}
