/** The custom property the app shell reads for an open conversation's height. */
export const CHAT_VIEWPORT_HEIGHT_PROPERTY = '--chat-viewport-height';

/*
 * A keyboard takes far more than this share of the screen. Smaller gaps between the visible
 * area and the layout viewport (a browser bar sliding away, rounding) are left to `100dvh`.
 */
const KEYBOARD_MIN_SHARE = 0.15;
/** Pinch zoom also shrinks the visible area; that is not a keyboard. */
const ZOOM_TOLERANCE = 0.01;

type ChatViewportInput = {
  /** `visualViewport.height`: the part of the screen the keyboard leaves free. */
  visualHeight: number | undefined;
  /** `document.documentElement.clientHeight`: the layout viewport, which iOS does not shrink. */
  layoutHeight: number;
  /** `visualViewport.scale`. */
  scale: number;
};

/**
 * The height for an open conversation while a keyboard covers part of the screen, in whole
 * pixels, or null to keep the shell's own `100dvh`. Null whenever the browser already resized
 * the layout for the keyboard (Android), so only iOS, which pans instead, gets a value.
 */
export function chatViewportHeight({
  visualHeight,
  layoutHeight,
  scale,
}: ChatViewportInput): string | null {
  if (!visualHeight || !Number.isFinite(visualHeight) || visualHeight <= 0) return null;
  if (Math.abs(scale - 1) > ZOOM_TOLERANCE) return null;
  if (layoutHeight - visualHeight < layoutHeight * KEYBOARD_MIN_SHARE) return null;
  return `${Math.round(visualHeight)}px`;
}
