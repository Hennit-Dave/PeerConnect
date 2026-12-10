import { createClient } from 'npm:@supabase/supabase-js@2';

import { requireEnv } from '../_shared/guard.ts';
import { type BookingStore, createHandler } from './handler.ts';

// Service role is allowed here only (L-14, SEC-10). Errors carry error.code to the log, no values.
function serviceRoleStore(): BookingStore {
  const supabase = () =>
    createClient(requireEnv('SUPABASE_URL'), requireEnv('SUPABASE_SERVICE_ROLE_KEY'));

  return {
    async load(bookingId) {
      const { data, error } = await supabase()
        .from('bookings')
        .select('status, scheduled_start_utc, scheduled_end_utc, daily_room_url')
        .eq('id', bookingId)
        .maybeSingle();
      if (error) {
        console.error('create_video_room_load_failed', error.code);
        throw new Error('load_failed');
      }
      return data;
    },
    async storeUrlIfEmpty(bookingId, url) {
      const { data, error } = await supabase()
        .from('bookings')
        .update({ daily_room_url: url })
        .eq('id', bookingId)
        .is('daily_room_url', null)
        .select('id');
      if (error) {
        console.error('create_video_room_store_failed', error.code);
        throw new Error('store_failed');
      }
      return data.length === 1;
    },
  };
}

Deno.serve(createHandler({ fetch, store: serviceRoleStore() }));
