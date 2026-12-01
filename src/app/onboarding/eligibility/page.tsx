import { redirect } from 'next/navigation';

import { EligibilityForm } from '@/features/auth/components/eligibility-form';
import { createClient } from '@/lib/supabase/server';

export default async function EligibilityPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect('/login');
  }

  const { data: eligibility, error } = await supabase.rpc('get_own_eligibility');
  if (error) {
    return (
      <main className="p-4">
        <p className="text-error" role="alert">
          Something went wrong. Please try again.
        </p>
      </main>
    );
  }

  const row = Array.isArray(eligibility) ? eligibility[0] : eligibility;
  if (row?.age_eligibility_confirmed && row.policy_accepted_at) {
    redirect(`/profile/${user.id}`);
  }

  return (
    <main>
      <EligibilityForm userId={user.id} />
    </main>
  );
}
