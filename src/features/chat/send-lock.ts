export type SendOutcome = 'sent' | 'failed' | 'busy';

/**
 * One send at a time (CS-05). The lock is taken before the first await, so a second Enter or
 * tap in the same tick is refused before any re-render. While it is held the composer makes
 * the box read-only (Dave, option B, 2026-12-09), so the text cannot change under the send.
 */
export function createSendLock() {
  let isInFlight = false;

  return {
    isLocked: () => isInFlight,
    /** `send` resolves true when the message was saved, false when it was refused. */
    async run(send: () => Promise<boolean>): Promise<SendOutcome> {
      if (isInFlight) return 'busy';
      isInFlight = true;
      try {
        return (await send()) ? 'sent' : 'failed';
      } finally {
        isInFlight = false;
      }
    },
  };
}

/** The box after a send: emptied only when the message was saved; otherwise the text stays. */
export function draftAfterSend(draft: string, outcome: SendOutcome): string {
  return outcome === 'sent' ? '' : draft;
}
