import { Suspense } from 'react';
import { redirect } from 'next/navigation';

import { PageContainer } from '@/components/ui/page-container';
import { createClient } from '@/lib/supabase/server';

import { RequestsList } from './requests-list';

export async function RequestsScreen() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect('/login');
  }

  return (
    <Suspense
      fallback={
        <PageContainer>
          <p className="text-sm text-on-surface-variant">Loading open requests…</p>
        </PageContainer>
      }
    >
      <RequestsList viewerId={user.id} />
    </Suspense>
  );
}
