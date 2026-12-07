'use client';

import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useRef, useState } from 'react';

import { bookingKeys } from '@/features/bookings/keys';
import { createClient } from '@/lib/supabase/browser';

import { chatKeys } from '../keys';
import { mergeMessages, type ChatMessage } from '../merge-messages';
import { parseRealtimeMessageRow } from '../queries';

export type ChatConnectionState = 'connecting' | 'live' | 'paused';

type ChatCacheData = {
  messages: ChatMessage[];
  hasMoreHistory: boolean;
};

/**
 * CS-02: subscribes only inside useEffect and always removes the channel on unmount.
 */
export function useBookingChatChannel(
  viewerId: string,
  bookingId: string,
  onIncomingFromOther: () => void,
): {
  connectionState: ChatConnectionState;
  reconnect: () => void;
} {
  const queryClient = useQueryClient();
  const [connectionState, setConnectionState] = useState<ChatConnectionState>('connecting');
  const [reconnectTick, setReconnectTick] = useState(0);
  const onIncomingRef = useRef(onIncomingFromOther);
  const wasPausedRef = useRef(false);

  useEffect(() => {
    onIncomingRef.current = onIncomingFromOther;
  }, [onIncomingFromOther]);

  useEffect(() => {
    if (!viewerId || !bookingId) return;

    let cancelled = false;
    const supabase = createClient();
    const channel = supabase
      .channel(`booking-chat:${bookingId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `booking_id=eq.${bookingId}`,
        },
        (payload) => {
          if (cancelled) return;
          const incoming = parseRealtimeMessageRow(payload.new);
          if (!incoming) return;

          queryClient.setQueryData<ChatCacheData>(
            chatKeys.messages(viewerId, bookingId),
            (prev) => {
              if (!prev) {
                return { messages: [incoming], hasMoreHistory: false };
              }
              return {
                ...prev,
                messages: mergeMessages(prev.messages, incoming),
              };
            },
          );

          if (incoming.senderId !== viewerId) {
            onIncomingRef.current();
          }
        },
      )
      .subscribe((status) => {
        if (cancelled) return;
        if (status === 'SUBSCRIBED') {
          setConnectionState('live');
          if (wasPausedRef.current) {
            wasPausedRef.current = false;
            void queryClient.invalidateQueries({
              queryKey: chatKeys.messages(viewerId, bookingId),
            });
          }
          return;
        }
        if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') {
          wasPausedRef.current = true;
          setConnectionState('paused');
        }
      });

    return () => {
      cancelled = true;
      void supabase.removeChannel(channel);
    };
  }, [bookingId, queryClient, reconnectTick, viewerId]);

  const reconnect = useCallback(() => {
    setConnectionState('connecting');
    setReconnectTick((tick) => tick + 1);
    void queryClient.invalidateQueries({ queryKey: chatKeys.messages(viewerId, bookingId) });
    void queryClient.invalidateQueries({ queryKey: bookingKeys.detail(viewerId, bookingId) });
  }, [bookingId, queryClient, viewerId]);

  return { connectionState, reconnect };
}
