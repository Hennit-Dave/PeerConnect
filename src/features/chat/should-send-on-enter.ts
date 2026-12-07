type EnterKeyPress = {
  key: string;
  shiftKey: boolean;
  /** True while an input method is still composing text. */
  isComposing: boolean;
  /** True when the primary pointer is a finger, as on a phone. */
  hasCoarsePointer: boolean;
};

/**
 * Whether this key press sends the message. A phone keyboard has no Shift+Enter, so on touch
 * devices Enter adds a new line and only the Send button sends.
 */
export function shouldSendOnEnter({
  key,
  shiftKey,
  isComposing,
  hasCoarsePointer,
}: EnterKeyPress): boolean {
  return key === 'Enter' && !shiftKey && !isComposing && !hasCoarsePointer;
}
