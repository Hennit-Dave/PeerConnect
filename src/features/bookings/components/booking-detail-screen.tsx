import { redirect } from 'next/navigation';

import { createClient } from '@/lib/supabase/server';

import { BookingDetailView } from './booking-detail-view';

type BookingDetailScreenProps = {
  bookingId: string;
  hasJustBooked: boolean;
  shouldOpenReschedule: boolean;
};

export async function BookingDetailScreen({
  bookingId,
  hasJustBooked,
  shouldOpenReschedule,
}: BookingDetailScreenProps) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect(`/login?next=${encodeURIComponent(`/bookings/${bookingId}`)}`);
  }

  return (
    <BookingDetailView
      bookingId={bookingId}
      viewerId={user.id}
      hasJustBooked={hasJustBooked}
      shouldOpenReschedule={shouldOpenReschedule}
    />
  );
}
