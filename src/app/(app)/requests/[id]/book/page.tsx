import { BookingScreen } from '@/features/bookings/components/booking-screen';

type BookingPageProps = {
  params: Promise<{ id: string }>;
};

export default async function BookingPage({ params }: BookingPageProps) {
  const { id } = await params;
  return <BookingScreen requestId={id} />;
}
