import { supabase } from '@/lib/supabase';

// An account without a preference row receives reaction pushes by default.
export async function getReactionPushEnabled(userId: string): Promise<boolean> {
  if (!userId) return false;
  const { data, error } = await supabase
    .from('dm_reaction_push_preferences')
    .select('enabled')
    .eq('user_id', userId)
    .maybeSingle();
  if (error) throw error;
  return data?.enabled ?? true;
}

export async function setReactionPushEnabled(
  userId: string, enabled: boolean
): Promise<void> {
  if (!userId) throw new Error('Not signed in');
  const { error } = await supabase
    .from('dm_reaction_push_preferences')
    .upsert({ user_id: userId, enabled, updated_at: new Date().toISOString() },
      { onConflict: 'user_id' });
  if (error) throw error;
}
