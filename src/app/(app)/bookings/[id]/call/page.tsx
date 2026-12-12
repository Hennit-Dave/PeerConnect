import { CallScreen } from '@/features/call/components/call-screen';

type CallPageProps = {
  params: Promise<{ id: string }>;
};

export default async function CallPage({ params }: CallPageProps) {
  const { id } = await params;
  return <CallScreen bookingId={id} />;
}
