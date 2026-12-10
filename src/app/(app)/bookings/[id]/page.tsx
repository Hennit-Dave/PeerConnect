import { BookingDetailScreen } from '@/features/bookings/components/booking-detail-screen';

type BookingDetailPageProps = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ booked?: string; reschedule?: string }>;
};

export default async function BookingDetailPage({ params, searchParams }: BookingDetailPageProps) {
  const [{ id }, { booked, reschedule }] = await Promise.all([params, searchParams]);
  return (
    <BookingDetailScreen
      bookingId={id}
      hasJustBooked={booked === '1'}
      shouldOpenReschedule={reschedule === '1'}
    />
  );
}
