'use client';

import { useEffect } from 'react';

import { CHAT_VIEWPORT_HEIGHT_PROPERTY, chatViewportHeight } from '../chat-viewport-height';

/**
 * While a conversation is open, sizes the app shell to the part of the screen the keyboard
 * leaves free. iOS does not shrink `dvh` for the keyboard; it pans the whole page up instead,
 * which hides the header and the messages. Without `visualViewport` nothing happens and the
 * shell keeps `100dvh`.
 */
export function useVisualViewportHeight() {
  useEffect(() => {
    const viewport = window.visualViewport;
    if (!viewport) return;
    const root = document.documentElement;

    function sync() {
      if (!viewport) return;
      const height = chatViewportHeight({
        visualHeight: viewport.height,
        layoutHeight: root.clientHeight,
        scale: viewport.scale,
      });
      if (height === null) {
        root.style.removeProperty(CHAT_VIEWPORT_HEIGHT_PROPERTY);
        return;
      }
      root.style.setProperty(CHAT_VIEWPORT_HEIGHT_PROPERTY, height);
      // The shell now fits above the keyboard, so undo the pan iOS made to reveal the box.
      if (window.scrollY !== 0) window.scrollTo(0, 0);
    }

    sync();
    viewport.addEventListener('resize', sync);
    return () => {
      viewport.removeEventListener('resize', sync);
      root.style.removeProperty(CHAT_VIEWPORT_HEIGHT_PROPERTY);
    };
  }, []);
}
