import { createClient } from '@/lib/supabase/server';

/**
 * Whether a signed-in user is suspended, for the first paint of a page. Row-level security hides
 * every profile from a suspended person, their own included, without an error. On a failed read
 * the page renders as usual: the database still refuses everything (N-05).
 */
export async function readSuspension(userId: string): Promise<boolean> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from('profiles')
    .select('id')
    .eq('id', userId)
    .maybeSingle();

  return !error && data === null;
}
