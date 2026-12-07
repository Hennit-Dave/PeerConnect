'use client';

import type { FormEvent, KeyboardEvent } from 'react';
import { useId, useRef, useState } from 'react';

import { PendingButton } from '@/components/ui/pending-button';

import { CHAT_CLOSED_COPY, CHAT_MAX_LENGTH } from '../constants';
import { parseMessageDraft } from '../schemas';
import { shouldSendOnEnter } from '../should-send-on-enter';

type ChatComposerProps = {
  isClosed: boolean;
  isPending: boolean;
  errorMessage: string | null;
  onSend: (content: string) => Promise<void>;
  onClearError: () => void;
};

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

  const activeError = validationError ?? errorMessage;
  const trimmedLength = draft.trim().length;

  async function submitCurrentDraft() {
    if (isPending) return;

    const parsed = parseMessageDraft(draft);
    if (!parsed.ok) {
      setValidationError(parsed.error);
      textareaRef.current?.focus();
      return;
    }

    setValidationError(null);
    try {
      await onSend(parsed.content);
      setDraft('');
    } catch {
      // Keep draft and allow the parent error banner to report what failed.
    } finally {
      textareaRef.current?.focus();
    }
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
    <form onSubmit={handleSubmit} className="flex flex-col gap-2" noValidate>
      <div className="flex items-baseline justify-between gap-2">
        <label htmlFor={inputId} className="text-sm font-semibold text-on-surface">
          Message
        </label>
        {draft.length > 750 ? (
          <span className="text-xs text-on-surface-variant">
            {trimmedLength}/{CHAT_MAX_LENGTH}
          </span>
        ) : null}
      </div>

      {/* One bar: the input grows with the draft, and Send stays level with its last line. */}
      <div className="flex items-end gap-2">
        <textarea
          ref={textareaRef}
          id={inputId}
          name="message"
          rows={2}
          value={draft}
          onChange={(event) => handleChange(event.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Write a message..."
          aria-invalid={activeError ? true : undefined}
          aria-describedby={activeError ? errorId : undefined}
          className="field-sizing-content max-h-40 min-h-16 min-w-0 flex-1 rounded-input border border-outline bg-surface-container-lowest px-3 py-2 text-base text-on-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        />
        <PendingButton
          type="submit"
          isPending={isPending}
          variant="primary"
          className="min-w-24 shrink-0 text-sm"
        >
          {isPending ? 'Sending...' : 'Send'}
        </PendingButton>
      </div>

      {activeError ? (
        <p
          id={errorId}
          role="alert"
          className="rounded-input bg-error-container px-3 py-2 text-sm text-error-on-container"
        >
          {activeError}
        </p>
      ) : null}

      {/* CSS picks the hint, so it matches the key handling without any state. */}
      <p className="text-xs text-on-surface-variant">
        <span className="pointer-coarse:hidden">Enter to send, Shift+Enter for a new line</span>
        <span className="hidden pointer-coarse:inline">Tap Send to send</span>
      </p>
    </form>
  );
}
