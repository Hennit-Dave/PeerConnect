/**
 * True when the send resolved. A rejection is not lost by returning false: the send mutation
 * keeps the error, and the chat shows it in its banner.
 */
export async function didSend(send: () => Promise<unknown>): Promise<boolean> {
  try {
    await send();
    return true;
  } catch {
    return false;
  }
}
