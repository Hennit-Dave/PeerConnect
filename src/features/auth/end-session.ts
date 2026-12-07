import { toAuthUserMessage } from './error-messages';

/** The two calls sign-out needs from the Supabase client. */
type SessionClient = {
  removeAllChannels: () => Promise<unknown>;
  auth: { signOut: () => Promise<{ error: { message: string } | null }> };
};

/**
 * Removes the live channels, then ends the session (CS-01). A failed removal never stops the
 * sign-out: it is reported back, so the caller can drop the channels another way.
 */
export async function endSession(client: SessionClient): Promise<{ hasLeftoverChannels: boolean }> {
  let hasLeftoverChannels = false;
  try {
    await client.removeAllChannels();
  } catch {
    hasLeftoverChannels = true;
  }

  const { error } = await client.auth.signOut();
  if (error) throw new Error(toAuthUserMessage(error.message));

  return { hasLeftoverChannels };
}
