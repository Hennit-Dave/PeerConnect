import { redirect } from 'next/navigation';
import { Suspense } from 'react';

import { createClient } from '@/lib/supabase/server';

import { ChatView } from './chat-view';

function ChatFallback() {
  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-8">
      <p role="status" className="text-sm text-on-surface-variant">
        Loading your chats…
      </p>
    </div>
  );
}

/** `/chat`: the list, or one conversation at `/chat?booking=<id>`. */
export async function ChatScreen() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect(`/login?next=${encodeURIComponent('/chat')}`);

  // The view reads `?booking=`, which Next.js only allows under a Suspense boundary.
  return (
    <Suspense fallback={<ChatFallback />}>
      <ChatView viewerId={user.id} />
    </Suspense>
  );
}
