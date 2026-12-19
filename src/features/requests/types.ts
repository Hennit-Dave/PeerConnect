import type { UtcTimeRange } from '@/lib/time/format';
import type { Enums } from '@/types/database.types';

export type RequestStatus = Enums<'request_status'>;
export type BookingStatus = Enums<'booking_status'>;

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

export type OwnRequestListItem = {
  id: string;
  description: string;
  status: RequestStatus;
  createdAt: string;
  expiresAt: string;
  subjects: RequestSubjectTag[];
};

export type RequestViewerBooking = {
  id: string;
  tutorId: string;
  requesterId: string;
  status: BookingStatus;
  scheduledStartUtc: string | null;
  scheduledEndUtc: string | null;
};

export type RequestDetail = {
  id: string;
  requesterId: string;
  description: string;
  status: RequestStatus;
  preferredTimes: UtcTimeRange[];
  createdAt: string;
  expiresAt: string;
  requesterAvgRating: number | null;
  requesterRatingCount: number;
  subjects: RequestSubjectTag[];
  booking: RequestViewerBooking | null;
};

export type RawSubject = {
  id: string;
  name: string;
  normalized_name: string;
};

export type RawRequestSubject = {
  subjects: RawSubject | RawSubject[] | null;
};

export type RawProfile = {
  avg_rating: number | null;
  rating_count: number;
};

export type RawBooking = {
  id: string;
  tutor_id: string;
  requester_id: string;
  status: BookingStatus;
  scheduled_start_utc: string | null;
  scheduled_end_utc: string | null;
};

export type RawOpenRequestRow = {
  id: string;
  description: string;
  created_at: string;
  expires_at: string;
  profiles: RawProfile | RawProfile[] | null;
  request_subjects: RawRequestSubject[] | null;
};

export type RawOwnRequestRow = {
  id: string;
  description: string;
  status: RequestStatus;
  created_at: string;
  expires_at: string;
  request_subjects: RawRequestSubject[] | null;
};
