import { useCallback, useEffect, useRef, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { AppState } from 'react-native';
import {
  listMessageReactions,
  type MessageKind,
  type MessageReactionRow,
} from '@/lib/supabase/message-reactions';

type ReactableMessage = {
  id: string;
  deleted_at?: string | null;
  removed_at?: string | null;
};

export function useMessageReactions(
  kind: MessageKind,
  messages: ReactableMessage[],
  userId: string
) {
  const [reactions, setReactions] = useState<MessageReactionRow[]>([]);
  const requestId = useRef(0);

  const messageIdsKey = messages
    .filter((message) => !message.deleted_at && !message.removed_at)
    .map((message) => message.id)
    .join('|');

  const refreshReactions = useCallback(async () => {
    const request = ++requestId.current;

    if (!userId || !messageIdsKey) {
      setReactions([]);
      return;
    }

    try {
      const next = await listMessageReactions(
        kind,
        messageIdsKey.split('|')
      );

      if (requestId.current === request) {
        setReactions(next);
      }
    } catch (error) {
      if (requestId.current === request) {
        setReactions([]);
      }
      throw error;
    }
  }, [kind, messageIdsKey, userId]);

  useEffect(() => {
    void refreshReactions().catch(() => {
      // Reaction errors must not prevent messages from loading.
    });

    return () => {
      requestId.current += 1;
    };
  }, [refreshReactions]);

  // Refresh while the conversation is visible.
  // Reaction rows remain protected by Supabase RLS.
  useFocusEffect(
    useCallback(() => {
      const refreshIfActive = () => {
        if (AppState.currentState === 'active' && userId && messageIdsKey) {
          void refreshReactions().catch(() => {});
        }
      };

      const interval = setInterval(refreshIfActive, 6000);

      const listener = AppState.addEventListener('change', (state) => {
        if (state === 'active') refreshIfActive();
      });

      return () => {
        clearInterval(interval);
        listener.remove();
      };
    }, [refreshReactions, userId, messageIdsKey])
  );

  return { reactions, refreshReactions };
}
