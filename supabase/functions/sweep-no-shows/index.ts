import { createClient } from 'npm:@supabase/supabase-js@2';

import { requireEnv } from '../_shared/guard.ts';
import { createHandler } from './handler.ts';

// Service role is allowed here only (L-14, SEC-10). The client is made after the secret check.
Deno.serve(
  createHandler({
    sweep: () =>
      createClient(requireEnv('SUPABASE_URL'), requireEnv('SUPABASE_SERVICE_ROLE_KEY')).rpc(
        'sweep_no_shows',
      ),
  }),
);
