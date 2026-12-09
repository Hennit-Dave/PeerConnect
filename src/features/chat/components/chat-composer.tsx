'use client';

import type { FormEvent, KeyboardEvent } from 'react';
import { useId, useRef, useState } from 'react';
import Loader2 from 'lucide-react/icons/loader-2';
import SendHorizontal from 'lucide-react/icons/send-horizontal';

import { CHAT_CLOSED_COPY, CHAT_MAX_LENGTH } from '../constants';
import { hasMessageText, parseMessageDraft } from '../schemas';
import { createSendLock, draftAfterSend } from '../send-lock';
import { shouldSendOnEnter } from '../should-send-on-enter';

type ChatComposerProps = {
  isClosed: boolean;
  isPending: boolean;
  errorMessage: string | null;
  /** Resolves false when the message was not saved. */
  onSend: (content: string) => Promise<boolean>;
  onClearError: () => void;
};

/** Shows the counter once the draft is near the cap. */
const COUNTER_FROM = 750;

/*
 * Active: the quiet `secondary` pair (7.09:1 icon on fill and fill on the bar). Coral stays for
 * the main calls to action. Disabled (nothing to send) and busy (sending) share the grey pair,
 * with no hover or press effect. Only colours change, so the circle never moves.
 */
const SEND_CLASS =
  'inline-flex size-11 shrink-0 items-center justify-center rounded-button-pill bg-secondary text-secondary-on transition-colors duration-instant enabled:not-aria-disabled:hover:brightness-95 enabled:not-aria-disabled:active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:bg-surface-container-high disabled:text-on-surface-variant aria-disabled:bg-surface-container-high aria-disabled:text-on-surface-variant';

export function ChatComposer({
  isClosed,
  isPending,
  errorMessage,
  onSend,
  onClearError,
}: ChatComposerProps) {
  const inputId = useId();
  const errorId = `${inputId}-error`;
  const [draft, setDraft] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);
  const [sendLock] = useState(createSendLock);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  if (isClosed) {
    return (
      <p
        role="status"
        className="rounded-input bg-surface-container-low px-3 py-3 text-sm text-on-surface-variant"
      >
        {CHAT_CLOSED_COPY}
      </p>
    );
  }

  const isBusy = isSending || isPending;
  const hasText = hasMessageText(draft);
  const activeError = validationError ?? errorMessage;
  const trimmedLength = draft.trim().length;

  async function submitCurrentDraft() {
    // Nothing to send: Enter does nothing, matching the disabled Send button.
    if (sendLock.isLocked() || !hasMessageText(draft)) return;

    const parsed = parseMessageDraft(draft);
    if (!parsed.ok) {
      setValidationError(parsed.error);
      textareaRef.current?.focus();
      return;
    }

    setValidationError(null);
    // Option B (Dave, 2026-12-09): the box is read-only until the send settles, so the draft
    // cleared on success is exactly the text that was sent.
    setIsSending(true);
    const outcome = await sendLock.run(() => onSend(parsed.content));
    setIsSending(false);
    setDraft((current) => draftAfterSend(current, outcome));
    textareaRef.current?.focus();
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void submitCurrentDraft();
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    const isSend = shouldSendOnEnter({
      key: event.key,
      shiftKey: event.shiftKey,
      isComposing: event.nativeEvent.isComposing,
      // Read at key-press time, so the server and the browser render the same HTML.
      hasCoarsePointer: window.matchMedia('(pointer: coarse)').matches,
    });
    if (isSend) {
      event.preventDefault();
      void submitCurrentDraft();
    }
  }

  function handleChange(value: string) {
    setDraft(value);
    if (validationError) setValidationError(null);
    if (errorMessage) onClearError();
  }

  return (
    <form onSubmit={handleSubmit} className="flex shrink-0 flex-col gap-1.5" noValidate>
      {activeError ? (
        <p
          id={errorId}
          role="alert"
          className="rounded-input bg-error-container px-3 py-2 text-sm text-error-on-container"
        >
          {activeError}
        </p>
      ) : null}

      <label htmlFor={inputId} className="sr-only">
        Message
      </label>
      {/* One pill: the box grows with the draft, and Send stays level with its last line. */}
      <div className="flex items-end gap-1 rounded-button-pill border border-outline bg-surface-container-lowest p-1 shadow-card focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-primary">
        <textarea
          ref={textareaRef}
          id={inputId}
          name="message"
          rows={1}
          value={draft}
          readOnly={isBusy}
          aria-busy={isBusy}
          onChange={(event) => handleChange(event.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Write a message..."
          aria-invalid={activeError ? true : undefined}
          aria-describedby={activeError ? errorId : undefined}
          // The pill draws the focus ring (focus-within above), so the box does not add its own.
          className="field-sizing-content max-h-32 min-h-11 min-w-0 flex-1 resize-none bg-transparent px-3 py-2.5 text-base text-on-surface placeholder:text-on-surface-variant focus:outline-0 read-only:text-on-surface-variant"
        />
        {/* Busy: aria-disabled and still focusable; the lock drops a second press. */}
        <button
          type="submit"
          aria-label="Send"
          // Really disabled while the box is empty, so it is skipped by Tab and cannot be pressed.
          // While sending the box is not empty, so this stays focusable and aria-disabled.
          disabled={!hasText && !isBusy}
          aria-disabled={isBusy}
          // A press must not take focus from the box: on phones the nav returns when the box
          // loses focus, the bar moves up, and the click would land where Send used to be. This
          // also keeps the keyboard open. Tab still reaches the button.
          onMouseDown={(event) => event.preventDefault()}
          aria-busy={isBusy}
          className={SEND_CLASS}
        >
          {isBusy ? (
            <Loader2
              aria-hidden="true"
              className="size-5 animate-spin motion-reduce:animate-none"
            />
          ) : (
            <SendHorizontal aria-hidden="true" className="size-5" />
          )}
        </button>
      </div>

      {/* CSS picks the hint, so it matches the key handling without any state. */}
      <p className="flex justify-between gap-2 px-3 text-xs text-on-surface-variant">
        <span>
          <span className="pointer-coarse:hidden">Enter to send, Shift+Enter for a new line</span>
          <span className="hidden pointer-coarse:inline">Tap Send to send</span>
        </span>
        {draft.length > COUNTER_FROM ? (
          <span>
            {trimmedLength}/{CHAT_MAX_LENGTH}
          </span>
        ) : null}
      </p>
    </form>
  );
}
