'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';

import { profileKeys } from '@/features/profile/keys';
import { requestKeys } from '@/features/requests/keys';

import type { SubmitRatingError } from '../error-messages';
import { ratingKeys } from '../keys';
import { submitRating, type OwnRating } from '../queries';
import type { RatingInput } from '../schemas';

export function useSubmitRating(viewerId: string, bookingId: string, rateeId: string) {
  const queryClient = useQueryClient();

  return useMutation<OwnRating, SubmitRatingError, RatingInput>({
    mutationFn: (input) => submitRating(bookingId, rateeId, input),
    // The default waits for a connection without saying so. This fails and shows the error.
    networkMode: 'always',
    // CS-03: only the row the database returned goes into the cache.
    onSuccess: (saved) => {
      queryClient.setQueryData<OwnRating | null>(ratingKeys.own(viewerId, bookingId), saved);
      // The trigger has just changed the ratee's average, shown on their profile and requests.
      void queryClient.invalidateQueries({ queryKey: profileKeys.detail(viewerId, rateeId) });
      void queryClient.invalidateQueries({ queryKey: requestKeys.all(viewerId) });
    },
    onError: (error) => {
      if (error.kind === 'failed') return;
      void queryClient.invalidateQueries({ queryKey: ratingKeys.own(viewerId, bookingId) });
    },
  });
}
