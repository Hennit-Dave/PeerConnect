import { createClient } from '@/lib/supabase/browser';

import { RATING_LOAD_FAILED_MESSAGE, toSubmitRatingError } from './error-messages';
import type { RatingInput } from './schemas';

export type OwnRating = {
  stars: number;
};

/** The rating the viewer gave on this booking, or null when they have not rated yet. */
export async function getOwnRating(bookingId: string, viewerId: string): Promise<OwnRating | null> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from('ratings')
    .select('stars')
    .eq('booking_id', bookingId)
    .eq('rater_id', viewerId)
    .maybeSingle();

  if (error) throw new Error(RATING_LOAD_FAILED_MESSAGE);
  return data;
}

/** The database takes the rater from the session, so no rater id is sent (SEC-02). */
export async function submitRating(
  bookingId: string,
  rateeId: string,
  { stars, comment }: RatingInput,
): Promise<OwnRating> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from('ratings')
    .insert({ booking_id: bookingId, ratee_id: rateeId, stars, comment })
    .select('stars')
    .single();

  if (error) throw toSubmitRatingError(error.code);
  return data;
}
