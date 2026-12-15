/**
 * Leaves a trace of a failed read-marker without showing the user anything (C-06, CS-03).
 * Only a fixed event name: never a booking id, a user id or the error itself (SEC-07, N-18).
 */
export function logMarkChatReadFailure(): void {
  console.error('mark_chat_read_failed');
}
