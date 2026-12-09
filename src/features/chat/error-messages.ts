export function toChatSendErrorMessage(rawMessage: string): string {
  const lower = rawMessage.toLowerCase();

  if (lower.includes('rate_limited')) {
    return 'You sent too many messages in a minute. Wait a moment and try again.';
  }
  if (lower.includes('chat_closed')) {
    return 'This session is closed, so new messages cannot be sent.';
  }
  if (lower.includes('messages_content_trimmed_length')) {
    return 'Messages must be between 1 and 1,000 characters.';
  }
  if (
    lower.includes('row-level security') ||
    lower.includes('not_allowed') ||
    lower.includes('permission denied')
  ) {
    return 'You cannot send messages in this conversation.';
  }
  if (lower.includes('jwt') || lower.includes('not authenticated')) {
    return 'Sign in again to send messages.';
  }
  return 'Could not send your message. Please try again.';
}

export function toChatLoadErrorMessage(rawMessage: string): string {
  const lower = rawMessage.toLowerCase();
  if (lower.includes('jwt') || lower.includes('not authenticated')) {
    return 'Sign in again to view messages.';
  }
  return 'Could not load messages. Try again.';
}

export function toChatListErrorMessage(rawMessage: string): string {
  const lower = rawMessage.toLowerCase();
  if (lower.includes('jwt') || lower.includes('not authenticated')) {
    return 'Sign in again to see your chats.';
  }
  return 'Could not load your chats. Try again.';
}
