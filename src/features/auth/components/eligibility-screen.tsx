import { redirect } from 'next/navigation';

import { createClient } from '@/lib/supabase/server';

import { EligibilityForm } from './eligibility-form';

export async function EligibilityScreen() {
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
      <div className="p-4">
        <p className="text-error" role="alert">
          Something went wrong. Please try again.
        </p>
      </div>
    );
  }

  const row = Array.isArray(eligibility) ? eligibility[0] : eligibility;
  if (row?.age_eligibility_confirmed && row.policy_accepted_at) {
    redirect(`/profile/${user.id}`);
  }

  return <EligibilityForm userId={user.id} />;
}
