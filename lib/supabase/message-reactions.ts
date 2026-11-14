import { supabase } from '@/lib/supabase';
import type { MessageReaction } from '@/components/message-reaction-picker';

export type MessageKind = 'direct' | 'group';

export type MessageReactionRow = {
  id: string;
  dm_message_id: string | null;
  group_message_id: string | null;
  user_id: string;
  emoji: MessageReaction;
  created_at: string;
  updated_at: string;
};

export async function listMessageReactions(
  kind: MessageKind,
  messageIds: string[]
): Promise<MessageReactionRow[]> {
  const ids = Array.from(new Set(messageIds.filter(Boolean)));
  if (!ids.length) return [];

  const column = kind === 'group'
    ? 'group_message_id'
    : 'dm_message_id';

  const results: MessageReactionRow[] = [];

  // Batch requests to avoid oversized URL filters.
  for (let offset = 0; offset < ids.length; offset += 100) {
    const batch = ids.slice(offset, offset + 100);

    const { data, error } = await supabase
      .from('dm_message_reactions')
      .select(
        'id,dm_message_id,group_message_id,user_id,emoji,created_at,updated_at'
      )
      .in(column, batch);

    if (error) throw error;

    results.push(...((data ?? []) as MessageReactionRow[]));
  }

  return results;
}

export async function setMessageReaction(
  kind: MessageKind,
  messageId: string,
  reaction: MessageReaction | null
): Promise<void> {
  if (!messageId) throw new Error('Message unavailable');

  const { error } = await supabase.rpc(
    'dm_set_message_reaction',
    {
      p_message_id: messageId,
      p_group: kind === 'group',
      p_reaction: reaction,
    }
  );

  if (error) throw error;
}
