'use client';

import { useMutation } from '@tanstack/react-query';
import { useEffect } from 'react';

import { createClient } from '@/lib/supabase/browser';
import { getBrowserTimeZone } from '@/lib/time/format';

// One write per person for as long as the app stays loaded. Keyed by user id, so the next
// person on a shared computer still gets theirs written (CS-01).
const recordedUserIds = new Set<string>();

/**
 * Stores the browser's zone on the viewer's own profile, so the other participant of a booking
 * can read the session in it (PRD §7). Background bookkeeping: no screen shows its result.
 */
export function useRecordTimeZone(userId: string) {
  const { mutate } = useMutation({
    mutationFn: async (timeZone: string) => {
      const supabase = createClient();
      const { error } = await supabase
        .from('profiles')
        .update({ timezone: timeZone })
        .eq('id', userId);
      if (error) throw new Error('time_zone_not_recorded');
    },
    // The next screen that uses this hook tries again.
    onError: () => recordedUserIds.delete(userId),
  });

  useEffect(() => {
    if (recordedUserIds.has(userId)) return;
    recordedUserIds.add(userId);
    mutate(getBrowserTimeZone());
  }, [mutate, userId]);
}
