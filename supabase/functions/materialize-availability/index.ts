import { createClient } from 'npm:@supabase/supabase-js@2';

import { requireEnv, safeEqual } from '../_shared/guard.ts';

Deno.serve(async (req) => {
  try {
    const sent = req.headers.get('x-cron-secret') ?? '';
    if (!safeEqual(sent, requireEnv('CRON_SECRET'))) {
      return new Response('forbidden', { status: 403 });
    }

    if (req.method !== 'POST') {
      return new Response('method not allowed', { status: 405 });
    }

    const supabase = createClient(
      requireEnv('SUPABASE_URL'),
      requireEnv('SUPABASE_SERVICE_ROLE_KEY'),
    );

    const { data, error } = await supabase.rpc('materialize_availability_slots');
    if (error) {
      console.error('materialize_availability_failed', error.code);
      return new Response('error', { status: 500 });
    }
    if (typeof data !== 'number') {
      console.error('materialize_availability_failed', 'bad_result');
      return new Response('error', { status: 500 });
    }

    return Response.json({ inserted: data });
  } catch {
    return new Response('error', { status: 500 });
  }
});
