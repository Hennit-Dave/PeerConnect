import { redirect } from 'next/navigation';

import { BrandLogo } from '@/components/ui/brand-logo';
import { SuspendedScreen } from '@/features/safety/components/suspended-screen';
import { readSuspension } from '@/features/safety/read-suspension';
import { createClient } from '@/lib/supabase/server';

import { EligibilityModal } from './eligibility-modal';

/**
 * Target of the proxy rewrite (R-08). It renders only the eligibility modal over a plain
 * backdrop, never the screen the user asked for. The proxy is the gate (N-01); these checks
 * only keep a stray render safe.
 */
export async function EligibilityScreen() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect('/login');
  }

  // A suspended person cannot save the confirmation, so the dialog would never let them out.
  if (await readSuspension(user.id)) return <SuspendedScreen />;

  const { data: eligibility, error } = await supabase.rpc('get_own_eligibility');
  if (error) {
    return (
      <div className="p-4">
        <p className="text-error-on-container" role="alert">
          Something went wrong. Please try again.
        </p>
      </div>
    );
  }

  const row = Array.isArray(eligibility) ? eligibility[0] : eligibility;
  if (row?.age_eligibility_confirmed && row.policy_accepted_at) {
    redirect('/');
  }

  return (
    <div className="flex h-dvh items-start justify-center overflow-hidden bg-surface p-8">
      <BrandLogo size="md" />
      <EligibilityModal userId={user.id} />
    </div>
  );
}
