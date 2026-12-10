'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';

import { bookingKeys } from '@/features/bookings/keys';
import { createClient } from '@/lib/supabase/browser';

import { ClaimRequestError, toClaimRequestError } from '../error-messages';
import { requestKeys } from '../keys';

export function useClaimRequest(viewerId: string) {
  const queryClient = useQueryClient();

  function refreshAfterClaimOutcome(requestId: string) {
    void queryClient.invalidateQueries({ queryKey: requestKeys.openListPrefix(viewerId) });
    void queryClient.invalidateQueries({ queryKey: requestKeys.ownList(viewerId) });
    void queryClient.invalidateQueries({ queryKey: requestKeys.detail(viewerId, requestId) });
    // A claim creates a booking, which the Sessions list shows (R-11).
    void queryClient.invalidateQueries({ queryKey: bookingKeys.sessions(viewerId) });
  }

  return useMutation({
    mutationFn: async (requestId: string): Promise<string> => {
      const supabase = createClient();
      const { data, error } = await supabase.rpc('claim_request', {
        request_id: requestId,
        tutor_id: viewerId,
      });
      if (error) throw toClaimRequestError(error.message);
      return data;
    },
    // CS-03: never update optimistically; refresh from server on success or mapped state change.
    onSuccess: (_bookingId, requestId) => {
      refreshAfterClaimOutcome(requestId);
    },
    onError: (err, requestId) => {
      if (err instanceof ClaimRequestError && err.isMapped) {
        refreshAfterClaimOutcome(requestId);
      }
    },
  });
}
