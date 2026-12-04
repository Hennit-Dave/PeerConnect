import { redirect } from 'next/navigation';

import { createClient } from '@/lib/supabase/server';

import { RequestDetailView } from './request-detail-view';

type RequestDetailScreenProps = {
  requestId: string;
};

export async function RequestDetailScreen({ requestId }: RequestDetailScreenProps) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect(`/login?next=${encodeURIComponent(`/requests/${requestId}`)}`);
  }

  return <RequestDetailView requestId={requestId} viewerId={user.id} />;
}
