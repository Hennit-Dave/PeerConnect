import { RequestDetailScreen } from '@/features/requests/components/request-detail-screen';

type RequestDetailPageProps = {
  params: Promise<{ id: string }>;
};

export default async function RequestDetailPage({ params }: RequestDetailPageProps) {
  const { id } = await params;
  return <RequestDetailScreen requestId={id} />;
}
