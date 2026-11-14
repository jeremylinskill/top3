import AppText from '@/components/app-text';
import { useAppColors } from '@/hooks/use-app-colors';
import { GROUP_DM_ENABLED } from '@/lib/dm-availability';
import { subscribeToTableChanges } from '@/lib/supabase/realtime';
import { getProfilesByIds } from '@/lib/supabase/profiles';
import {
  getMyGroupReadStates, hasUnreadGroupMessages, listGroupConversations,
  listGroupMessages, listMyGroupMemberships, respondToGroupInvitation,
  type GroupConversation, type GroupMember, type GroupMessage,
} from '@/lib/supabase/group-messages';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, AppState, Pressable, StyleSheet, View } from 'react-native';

export type GroupInboxRow = {
  group: GroupConversation;
  member: GroupMember;
  unread: boolean;
  latest: GroupMessage | null;
  senderName: string | null;
};

export function GroupAvatar() {
  return (
    <LinearGradient
      colors={['#00D89A', '#00D2FD']}
      start={{ x: 0.5, y: 0 }}
      end={{ x: 0.5, y: 1 }}
      style={styles.groupAvatar}
    >
      <Ionicons name="people" size={25} color="#000000" />
    </LinearGradient>
  );
}

export function useGroupDmInbox(userId: string, refreshing: boolean) {
  const [rows, setRows] = useState<GroupInboxRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyGroupId, setBusyGroupId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (): Promise<GroupInboxRow[]> => {
    const memberships = await listMyGroupMemberships(userId);
    const ids = memberships.map((member) => member.group_id);
    if (!ids.length) return [];
    const [groups, reads] = await Promise.all([
      listGroupConversations(ids), getMyGroupReadStates(userId, ids),
    ]);
    const byGroupId = new Map(memberships.map((member) => [member.group_id, member]));
    const readByGroupId = new Map(reads.map((read) => [read.group_id, read.last_read_at]));
    const result: GroupInboxRow[] = [];
    // Only accepted members may fetch messages. The RLS policy also hides
    // pre-join, removed and blocked messages; invitations stay metadata-only.
    for (let offset = 0; offset < groups.length; offset += 4) {
      const batch = groups.slice(offset, offset + 4);
      const entries = await Promise.all(batch.map(async (group): Promise<GroupInboxRow | null> => {
        const member = byGroupId.get(group.id);
        if (!member) return null;
        if (member.status !== 'accepted' || !group.last_message_at) {
          return { group, member, unread: false, latest: null, senderName: null };
        }
        const [page, unread] = await Promise.all([
          listGroupMessages(group.id, 1),
          hasUnreadGroupMessages(group.id, userId, readByGroupId.get(group.id) ?? null),
        ]);
        return { group, member, unread, latest: page[0] ?? null, senderName: null };
      }));
      for (const row of entries) if (row) result.push(row);
    }

    // Sender names are display-only: missing profiles fall back to "Member".
    const senderIds = Array.from(new Set(result
      .filter((row) => row.latest && row.latest.sender_id !== userId)
      .map((row) => row.latest!.sender_id)));
    if (senderIds.length) {
      try {
        const profiles = await getProfilesByIds(senderIds);
        const names = new Map(profiles.map((profile) => [
          profile.id, profile.displayName || profile.username,
        ]));
        for (const row of result) {
          if (row.latest) row.senderName = names.get(row.latest.sender_id) ?? null;
        }
      } catch {
        // Do not suppress an otherwise readable inbox if display names fail.
      }
    }
    return result.sort((a, b) =>
      new Date(b.group.last_message_at || b.group.created_at).getTime() -
      new Date(a.group.last_message_at || a.group.created_at).getTime()
    );
  }, [userId]);

  useFocusEffect(useCallback(() => {
    let active = true;
    let pending: ReturnType<typeof setTimeout> | null = null;
    if (!GROUP_DM_ENABLED || !userId) {
      setRows([]);
      setLoading(false);
      return () => { active = false; };
    }

    const fetchRows = () => {
      if (!active || AppState.currentState !== 'active') return;
      void load().then((next) => {
        if (active) { setRows(next); setError(null); }
      }).catch((cause) => {
        if (active) setError(cause instanceof Error ? cause.message : 'Unable to load groups.');
      }).finally(() => {
        if (active) setLoading(false);
      });
    };
    const scheduleRefresh = () => {
      if (!active || AppState.currentState !== 'active') return;
      if (pending !== null) clearTimeout(pending);
      pending = setTimeout(() => { pending = null; fetchRows(); }, 200);
    };

    setLoading(true);
    setError(null);
    fetchRows();

    // Metadata-only Realtime events; messages themselves are never published.
    // RLS limits group rows to invited/accepted participants.
    const unsubscribeGroups = subscribeToTableChanges({
      channelName: `dm-group-inbox-${userId}`,
      table: 'dm_group_conversations',
      events: ['INSERT', 'UPDATE'],
      onChange: scheduleRefresh,
      onSubscribed: scheduleRefresh,
    });
    const unsubscribeReadStates = subscribeToTableChanges({
      channelName: `dm-group-read-states-${userId}`,
      table: 'dm_group_read_states',
      filter: `user_id=eq.${userId}`,
      events: ['INSERT', 'UPDATE'],
      onChange: scheduleRefresh,
      onSubscribed: scheduleRefresh,
    });

    const appState = AppState.addEventListener('change', (state) => {
      if (state === 'active') scheduleRefresh();
    });
    return () => {
      active = false;
      if (pending !== null) clearTimeout(pending);
      unsubscribeGroups();
      unsubscribeReadStates();
      appState.remove();
    };
  }, [load, userId]));

  // Share the parent inbox's pull-to-refresh gesture without modifying its
  // existing one-to-one DM refresh behaviour.
  useEffect(() => {
    if (!refreshing || !GROUP_DM_ENABLED || !userId) return;
    let active = true;
    void load().then((next) => { if (active) setRows(next); })
      .catch((cause) => { if (active) setError(cause instanceof Error ? cause.message : 'Unable to load groups.'); });
    return () => { active = false; };
  }, [refreshing, load, userId]);

  const groups = useMemo(() => rows.filter((row) => row.member.status === 'accepted'), [rows]);
  const invitations = useMemo(() => rows.filter((row) => row.member.status === 'invited'), [rows]);

  async function respond(groupId: string, accept: boolean) {
    if (!GROUP_DM_ENABLED || busyGroupId || !userId) return;
    setBusyGroupId(groupId);
    setError(null);
    try {
      await respondToGroupInvitation(groupId, accept);
      if (accept) {
        router.push({ pathname: '/dm-group-conversation', params: { groupId } });
      } else {
        setRows((current) => current.filter((row) => row.group.id !== groupId));
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to respond to invitation.');
    } finally {
      setBusyGroupId(null);
    }
  }

  function retry() {
    setError(null);
    setLoading(true);
    void load().then((next) => { setRows(next); setError(null); }).catch((cause) => {
      setError(cause instanceof Error ? cause.message : 'Unable to load groups.');
    }).finally(() => setLoading(false));
  }

  return { groups, invitations, loading, error, busyGroupId, respond, retry };
}

type InvitationsProps = {
  inbox: ReturnType<typeof useGroupDmInbox>;
  searchQuery: string;
};

export default function GroupDmInboxSection({ inbox, searchQuery }: InvitationsProps) {
  const colors = useAppColors();
  const { invitations, loading, error, busyGroupId, respond, retry } = inbox;
  const term = searchQuery.trim().toLocaleLowerCase();
  const filteredInvitations = term
    ? invitations.filter((row) => row.group.name.toLocaleLowerCase().includes(term))
    : invitations;
  if (!GROUP_DM_ENABLED || (!loading && !error && !filteredInvitations.length)) return null;

  return (
    <View style={styles.section}>
      {loading ? <View style={styles.loading}><ActivityIndicator color={colors.tertiaryText} /></View> : null}
      {error ? (
        <View style={styles.error}>
          <AppText variant="body" tone="secondary">{error}</AppText>
          <Pressable accessibilityRole="button" onPress={retry}>
            <AppText variant="action">Try again</AppText>
          </Pressable>
        </View>
      ) : null}
      {filteredInvitations.length ? (
        <View style={styles.subsection}>
          <AppText variant="sectionTitle" style={styles.heading}>Group invitations</AppText>
          {filteredInvitations.map(({ group }) => (
            <View key={group.id} style={[styles.card, { backgroundColor: colors.surface }]}>
              <View style={styles.identity}>
                <GroupAvatar />
                <View style={styles.titleBlock}>
                  <AppText variant="selectionTitle" numberOfLines={2}>{group.name}</AppText>
                  <AppText variant="caption" tone="secondary">You're invited to join</AppText>
                </View>
              </View>
              <View style={styles.actions}>
                <Pressable accessibilityRole="button" accessibilityLabel={`Decline invitation to ${group.name}`}
                  disabled={busyGroupId !== null} onPress={() => { void respond(group.id, false); }}
                  style={[styles.action, { borderColor: colors.border, borderWidth: 1 }]}>
                  <AppText variant="label">Decline</AppText>
                </Pressable>
                <Pressable accessibilityRole="button" accessibilityLabel={`Accept invitation to ${group.name}`}
                  disabled={busyGroupId !== null} onPress={() => { void respond(group.id, true); }}
                  style={[styles.action, { backgroundColor: colors.accent }]}>
                  {busyGroupId === group.id ? <ActivityIndicator color="#151515" size="small" /> : (
                    <AppText variant="label" tone="onPrimary">Accept</AppText>
                  )}
                </Pressable>
              </View>
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { paddingBottom: 12 },
  groupAvatar: { width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center' },
  subsection: { marginTop: 16, gap: 10 },
  heading: { marginHorizontal: 20, marginBottom: 2 },
  loading: { padding: 12 },
  error: { marginHorizontal: 20, paddingVertical: 10, gap: 6 },
  card: { borderRadius: 14, marginHorizontal: 20, padding: 14, gap: 12 },
  identity: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  titleBlock: { flex: 1, minWidth: 0, gap: 2 },
  actions: { flexDirection: 'row', gap: 10 },
  action: { flex: 1, borderRadius: 10, minHeight: 42, alignItems: 'center', justifyContent: 'center' },
});
