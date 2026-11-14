import AppText from '@/components/app-text';
import IdentityRowCard from '@/components/ui/identity-row-card';
import GroupAvatarStack, { type GroupAvatarMember } from '@/components/ui/group-avatar-stack';
import GroupDmInboxSection, { useGroupDmInbox, type GroupInboxRow } from '@/components/group-dm-inbox-section';
import PageHeader from '@/components/page-header';
import PrimaryButton from '@/components/primary-button';
import ScreenHeader, { SCREEN_HEADER_HEIGHT } from '@/components/screen-header';
import SearchInput from '@/components/search-input';
import UserAvatar from '@/components/user-avatar';
import { useAppColors } from '@/hooks/use-app-colors';
import { useAuth } from '@/hooks/use-auth';
import { useHomeStickyHeader } from '@/hooks/use-home-sticky-header';
import { DM_NAV_ENABLED, GROUP_DM_ENABLED } from '@/lib/dm-availability';
import { getCachedDmRecipients, loadDmRecipientProfiles } from '@/lib/dm-recipient-profiles-cache';
import {
  getMyDmReadStates,
  getDmConversationsByIds,
  hasUnreadDmMessages,
  getOtherDmParticipant,
  listDmConversations,
  openDmConversation,
  listDmMessages,
  searchDmMessages,
  type DmConversation,
  type DmMessage,
} from '@/lib/supabase/direct-messages';
import { getProfilesByIds } from '@/lib/supabase/profiles';
import {
  getGroupConversation,
  getGroupMembers,
  listMyGroupMemberships,
} from '@/lib/supabase/group-messages';
import { subscribeToTableChanges } from '@/lib/supabase/realtime';
import type { UserProfile } from '@/types/user-profile';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import Reanimated from 'react-native-reanimated';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  AppState,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

type SearchMessageItem = {
  message: DmMessage;
  otherName: string;
  otherAvatarUrl?: string | null;
};

type ConversationItem = {
  conversation: DmConversation;
  otherUserId: string;
  profile: UserProfile | null;
  latest: DmMessage | null;
  unread: boolean;
};

type InboxItem =
  | { kind: 'direct'; item: ConversationItem }
  | { kind: 'group'; item: GroupInboxRow };

function relativeTime(timestamp: string | null): string {
  if (!timestamp) return '';
  const elapsed = Date.now() - new Date(timestamp).getTime();
  if (!Number.isFinite(elapsed) || elapsed < 0) return '';
  const minutes = Math.floor(elapsed / 60000);
  if (minutes < 1) return 'Now';
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}

function previewText(message: Pick<DmMessage, 'body' | 'shared_collection_id'>): string {
  if (message.shared_collection_id) return 'Shared a Top 3';
  return message.body.replace(/\s+/g, ' ').trim() || 'Message';
}

function shortTime(timestamp: string): string {
  return relativeTime(timestamp).replace(/ ago$/, '');
}

export default function MessagesScreen() {
  const colors = useAppColors();
  const insets = useSafeAreaInsets();
  // Match the Home, Create and Profile header's scroll-away behaviour.
  const ignoreScroll = useCallback((_y: number) => {}, []);
  const ignoreScrolled = useCallback((_scrolled: boolean) => {}, []);
  const { scrollHandler: onHeaderScroll, headerStyle: headerStyle } =
    useHomeStickyHeader(ignoreScroll, ignoreScrolled);
  const { user } = useAuth();
  const userId = user?.id ?? '';
  const [items, setItems] = useState<ConversationItem[]>([]);
  const [query, setQuery] = useState('');
  const [matchedMessages, setMatchedMessages] = useState<SearchMessageItem[]>([]);
  const [eligiblePeople, setEligiblePeople] = useState<UserProfile[]>([]);
  const [peopleLoading, setPeopleLoading] = useState(false);
  const [peopleError, setPeopleError] = useState<string | null>(null);
  const [openingPersonId, setOpeningPersonId] = useState<string | null>(null);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const generation = useRef(0);
  const groupInbox = useGroupDmInbox(userId, refreshing);

  const [groupAvatars, setGroupAvatars] = useState<
    Record<string, GroupAvatarMember[]>
  >({});

  const groupAvatarIds = GROUP_DM_ENABLED
    ? groupInbox.groups.map(({ group }) => group.id).sort().join('|')
    : '';

  useEffect(() => {
    if (!userId || !groupAvatarIds) {
      setGroupAvatars({});
      return;
    }

    let active = true;

    async function loadGroupAvatars() {
      try {
        const groupIds = groupAvatarIds.split('|');
        const acceptedByGroup = new Map<string, string[]>();

        for (let offset = 0; offset < groupIds.length; offset += 4) {
          const batch = await Promise.all(
            groupIds.slice(offset, offset + 4).map(async (id) => {
              try {
                const members = await getGroupMembers(id);
                return {
                  id,
                  ids: members
                    .filter((member) => member.status === 'accepted')
                    .slice(0, 2)
                    .map((member) => member.user_id),
                };
              } catch {
                return { id, ids: [] as string[] };
              }
            })
          );

          if (!active) return;

          for (const { id, ids } of batch) {
            acceptedByGroup.set(id, ids);
          }
        }

        const ids = Array.from(
          new Set(Array.from(acceptedByGroup.values()).flat())
        );
        const profiles = ids.length ? await getProfilesByIds(ids) : [];

        if (!active) return;

        const byId = new Map(profiles.map((profile) => [profile.id, profile]));
        const next: Record<string, GroupAvatarMember[]> = {};

        for (const groupId of groupIds) {
          next[groupId] = (acceptedByGroup.get(groupId) ?? []).map((id) => {
            const profile = byId.get(id);
            return {
              id,
              displayName: profile?.displayName || profile?.username || 'Member',
              avatarUrl: profile?.avatarUrl,
            };
          });
        }

        setGroupAvatars(next);
      } catch {
        if (active) setGroupAvatars({});
      }
    }

    void loadGroupAvatars();

    return () => {
      active = false;
    };
  }, [userId, groupAvatarIds]);

  const params = useLocalSearchParams<{
    notificationGroupId?: string;
    notificationCheck?: string;
  }>();
  const notificationGroupId =
    GROUP_DM_ENABLED && typeof params.notificationGroupId === 'string'
      ? params.notificationGroupId : '';
  const invitationKey =
    `${notificationGroupId}:${params.notificationCheck ?? ''}`;

  const [invitationResult, setInvitationResult] = useState<{
    key: string;
    status: 'available' | 'unavailable' | 'error';
  } | null>(null);

  useEffect(() => {
    if (!notificationGroupId || !userId) return;
    let active = true;

    void Promise.all([
      getGroupConversation(notificationGroupId),
      listMyGroupMemberships(userId),
    ]).then(([group, memberships]) => {
      if (!active) return;
      const membership = memberships.find(
        (member) => member.group_id === notificationGroupId
      );
      const accessible = !!group && (
        membership?.status === 'invited' ||
        membership?.status === 'accepted'
      );
      setInvitationResult({
        key: invitationKey,
        status: accessible ? 'available' : 'unavailable',
      });
    }).catch(() => {
      if (active) {
        setInvitationResult({ key: invitationKey, status: 'error' });
      }
    });

    return () => { active = false; };
  }, [notificationGroupId, invitationKey, userId]);

  const invitationStatus = notificationGroupId
    ? invitationResult?.key === invitationKey
      ? invitationResult.status
      : 'checking'
    : 'none';

  const refresh = useCallback(async (pull = false, silent = false) => {
    const current = ++generation.current;
    if (!userId) {
      setItems([]);
      setLoading(false);
      setRefreshing(false);
      return;
    }
    if (pull) setRefreshing(true);
    else if (!silent) setLoading(true);
    if (!silent) setError(null);
    try {
      const conversations = await listDmConversations(userId, 30);
      const ids = conversations.map((conversation) => conversation.id);
      const otherIds = conversations
        .map((conversation) => getOtherDmParticipant(conversation, userId))
        .filter((id): id is string => Boolean(id));
      const [profiles, readStates, latestPages] = await Promise.all([
        otherIds.length ? getProfilesByIds(otherIds) : Promise.resolve([]),
        getMyDmReadStates(userId, ids),
        // First inbox implementation: one latest-message request per chat.
        // Replace with a server-side paginated inbox query as usage grows.
        Promise.all(conversations.map(async (conversation) => {
          const last = await listDmMessages(conversation.id, 1);
          return last[0] ?? null;
        })),
      ]);
      if (current !== generation.current) return;
      const profilesById = new Map(profiles.map((profile) => [profile.id, profile]));
      const readsById = new Map(readStates.map((read) => [read.conversation_id, read]));

      // The last message can be outgoing even when an earlier incoming message
      // is still unread. Check incoming-message existence rather than inferring
      // unread state solely from the latest preview. Limit request concurrency.
      const unreadById = new Map<string, boolean>();
      for (let offset = 0; offset < conversations.length; offset += 4) {
        const batch = conversations.slice(offset, offset + 4);
        const flags = await Promise.all(batch.map(async (conversation, index) => {
          const readAt = readsById.get(conversation.id)?.last_read_at ?? null;
          const last = latestPages[offset + index];
          if (!conversation.last_message_at ||
              (readAt && new Date(conversation.last_message_at).getTime() <= new Date(readAt).getTime())) {
            return false;
          }
          // Avoid an extra request when the newest message itself proves unread.
          if (last && last.sender_id !== userId &&
              (!readAt || new Date(last.created_at).getTime() > new Date(readAt).getTime())) {
            return true;
          }
          return hasUnreadDmMessages(conversation.id, userId, readAt);
        }));
        if (current !== generation.current) return;
        batch.forEach((conversation, index) => unreadById.set(conversation.id, flags[index]));
      }
      const rows: ConversationItem[] = [];
      conversations.forEach((conversation, index) => {
        const otherId = getOtherDmParticipant(conversation, userId);
        if (!otherId) return;
        const last = latestPages[index];
        rows.push({
          conversation,
          otherUserId: otherId,
          profile: profilesById.get(otherId) ?? null,
          latest: last,
          unread: unreadById.get(conversation.id) ?? false,
        });
      });
      setItems(rows);
      setError(null);
    } catch (cause) {
      if (current !== generation.current) return;
      if (!silent) {
        setError(cause instanceof Error ? cause.message : 'Unable to load messages.');
      }
    } finally {
      if (current === generation.current) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, [userId]);

  // The inbox contains only conversations with message history. Opening a chat
  // without sending a message must not automatically populate this section.
  const startedConversations = useMemo(
    () => items.filter((item) => item.latest !== null),
    [items]
  );

  // Load mutually-followed, unblocked accounts once per screen focus, not once
  // per search keystroke. The database validates eligibility again on opening.
  useFocusEffect(useCallback(() => {
    let active = true;
    if (!DM_NAV_ENABLED || !userId) {
      setEligiblePeople([]);
      setPeopleLoading(false);
      setPeopleError(null);
      return () => { active = false; };
    }
    // Render previously validated recipients immediately when returning here.
    // Refresh in the background; the server remains the source of truth.
    const cached = getCachedDmRecipients(userId);
    setEligiblePeople(cached ?? []);
    setPeopleLoading(cached === null);
    setPeopleError(null);
    void loadDmRecipientProfiles(userId).then((profiles) => {
      if (active) setEligiblePeople(profiles);
    }).catch((cause) => {
      if (active && cached === null) {
        setPeopleError(
          cause instanceof Error ? cause.message : 'Unable to load people.'
        );
      }
    }).finally(() => {
      if (active) setPeopleLoading(false);
    });
    return () => { active = false; };
  }, [userId]));

  // Suggestions include eligible people with no chat and eligible people whose
  // chat exists but has no messages. Neither group belongs in Conversations.
  const peopleWithoutMessages = useMemo(() => {
    const chattedWith = new Set(startedConversations.map((item) => item.otherUserId));
    return eligiblePeople.filter((person) => !chattedWith.has(person.id))
      .sort((a, b) =>
        (a.displayName || a.username).localeCompare(b.displayName || b.username)
      );
  }, [eligiblePeople, startedConversations]);
  const suggestedPeople = peopleWithoutMessages.slice(0, 5);

  // Search the inbox by participant and message bodies across RLS-visible chats.
  const normalizedQuery = query.trim().toLocaleLowerCase();
  const matchingConversations = useMemo(() => {
    if (!normalizedQuery) return startedConversations;
    return startedConversations.filter((item) => {
      const name = item.profile?.displayName ?? '';
      const handle = item.profile?.username ?? '';
      return name.toLocaleLowerCase().includes(normalizedQuery) ||
        handle.toLocaleLowerCase().includes(normalizedQuery);
    });
  }, [startedConversations, normalizedQuery]);

  // Combine accepted groups and started one-to-one chats by latest activity.
  // Invitations remain separate because they require an explicit response.
  const unifiedConversations = useMemo<InboxItem[]>(() => {
    const direct: InboxItem[] = matchingConversations.map((item) => ({ kind: 'direct', item }));
    const groups: InboxItem[] = GROUP_DM_ENABLED
      ? groupInbox.groups.filter(({ group }) =>
          !normalizedQuery || group.name.toLocaleLowerCase().includes(normalizedQuery)
        ).map((item) => ({ kind: 'group', item }))
      : [];
    const activity = (row: InboxItem): number => {
      const timestamp = row.kind === 'group'
        ? row.item.group.last_message_at ?? row.item.group.created_at
        : row.item.latest?.created_at ?? row.item.conversation.created_at;
      return new Date(timestamp).getTime() || 0;
    };
    return [...direct, ...groups].sort((a, b) => activity(b) - activity(a));
  }, [matchingConversations, groupInbox.groups, normalizedQuery]);

  const matchingPeople = useMemo(() => {
    if (!DM_NAV_ENABLED || normalizedQuery.length < 2) return [];
    return peopleWithoutMessages.filter((person) =>
      (person.displayName ?? '').toLocaleLowerCase().includes(normalizedQuery) ||
      person.username.toLocaleLowerCase().includes(normalizedQuery)
    ).slice(0, 20);
  }, [peopleWithoutMessages, normalizedQuery]);

  async function startConversation(person: UserProfile) {
    if (!DM_NAV_ENABLED || openingPersonId || !userId) return;
    setOpeningPersonId(person.id);
    setPeopleError(null);
    try {
      // This RPC independently checks mutual follows and blocks; existing
      // conversations are returned rather than duplicated.
      const conversationId = await openDmConversation(person.id);
      router.push({ pathname: '/dm-conversation', params: { conversationId } });
    } catch (cause) {
      setPeopleError(cause instanceof Error ? cause.message : 'Unable to open conversation.');
    } finally {
      setOpeningPersonId(null);
    }
  }

  useEffect(() => {
    let active = true;
    setMatchedMessages([]);
    setSearchError(null);
    if (!userId || normalizedQuery.length < 2) {
      setSearching(false);
      return () => { active = false; };
    }
    setSearching(true);
    const pending = setTimeout(() => {
      void (async () => {
        try {
          const matches = await searchDmMessages(query, 40);
          const conversations = await getDmConversationsByIds(
            matches.map((match) => match.conversation_id)
          );
          const byConversation = new Map(conversations.map((row) => [row.id, row]));
          const people = conversations
            .map((row) => getOtherDmParticipant(row, userId))
            .filter((id): id is string => Boolean(id));
          const profiles = people.length ? await getProfilesByIds(people) : [];
          const byPerson = new Map(profiles.map((profile) => [profile.id, profile]));
          const results: SearchMessageItem[] = [];
          for (const message of matches) {
            const conversation = byConversation.get(message.conversation_id);
            const otherId = conversation && getOtherDmParticipant(conversation, userId);
            if (!otherId) continue;
            const profile = byPerson.get(otherId);
            results.push({
              message,
              otherName: profile?.displayName || profile?.username || 'Top 3 member',
              otherAvatarUrl: profile?.avatarUrl,
            });
          }
          if (active) setMatchedMessages(results);
        } catch (cause) {
          if (active) setSearchError(
            cause instanceof Error ? cause.message : 'Unable to search messages.'
          );
        } finally {
          if (active) setSearching(false);
        }
      })();
    }, 300);
    return () => { active = false; clearTimeout(pending); };
  }, [query, normalizedQuery, userId]);

  useFocusEffect(useCallback(() => {
    let active = true;
    let pending: ReturnType<typeof setTimeout> | null = null;
    const scheduleRefresh = () => {
      if (!active || AppState.currentState !== 'active') return;
      if (pending !== null) clearTimeout(pending);
      pending = setTimeout(() => {
        pending = null;
        if (active) void refresh(false, true);
      }, 200);
    };

    // One subscriber covers new conversations and activity in every chat.
    // Row-level security allows only conversations involving this account.
    const unsubscribeConversations = userId ? subscribeToTableChanges({
      channelName: `dm-inbox-${userId}`,
      table: 'dm_conversations',
      events: ['INSERT', 'UPDATE'],
      onChange: scheduleRefresh,
      onSubscribed: scheduleRefresh,
    }) : () => {};

    // Only the current account's read positions are published. This also
    // synchronizes unread dots when a second signed-in device reads a chat.
    const unsubscribeReadStates = userId ? subscribeToTableChanges({
      channelName: `dm-read-states-${userId}`,
      table: 'dm_read_states',
      filter: `user_id=eq.${userId}`,
      events: ['INSERT', 'UPDATE'],
      onChange: scheduleRefresh,
      onSubscribed: scheduleRefresh,
    }) : () => {};

    const appState = AppState.addEventListener('change', (state) => {
      if (state === 'active') scheduleRefresh();
    });
    void refresh();
    return () => {
      active = false;
      if (pending !== null) clearTimeout(pending);
      generation.current += 1;
      unsubscribeConversations();
      unsubscribeReadStates();
      appState.remove();
    };
  }, [userId, refresh]));

  // Keep the large section title and search in the same scroll surface as
  // the conversations. The wordmark and its navigation controls roll away.
  const listHeading = (
    <>
      <PageHeader title="Messages" />
      <View style={styles.searchWrapper}>
        <SearchInput
          borderless
          value={query}
          onChangeText={setQuery}
          onClear={() => setQuery('')}
          placeholder="Search people and messages"
          accessibilityLabel="Search people, conversations and messages"
        />
      </View>
    </>
  );

  return (
    <SafeAreaView
      edges={['left', 'right']}
      style={[styles.screen, { backgroundColor: colors.background }]}>
      <Reanimated.View
        pointerEvents="box-none"
        style={[
          styles.stickyHeader,
          { height: insets.top + SCREEN_HEADER_HEIGHT + 16 },
          headerStyle,
        ]}>
        <ScreenHeader
          showBackButton
          overlay
          featheredBackdrop
          androidStatusBarGlass
          rightIconName={
            notificationGroupId && invitationStatus !== 'available'
              ? undefined
              : 'create-outline'
          }
          rightAccessibilityLabel="New message"
          onRightPress={() => router.push('/dm-new-conversation')}
        />
      </Reanimated.View>
      {notificationGroupId && invitationStatus !== 'available' ? (
        <View style={[
          styles.fallback,
          { paddingTop: insets.top + SCREEN_HEADER_HEIGHT },
        ]}>
          <View style={{
            flex: 1,
            alignItems: 'center',
            justifyContent: 'center',
            paddingHorizontal: 20,
            paddingBottom: 48,
          }}>
            {invitationStatus === 'checking' ? (
              <ActivityIndicator color={colors.tertiaryText} />
            ) : (
              <View style={{
                width: '100%',
                maxWidth: 400,
                paddingTop: 36,
                paddingBottom: 28,
                paddingHorizontal: 24,
                backgroundColor: colors.surface,
                borderRadius: 24,
                borderWidth: 1,
                borderColor: colors.border,
                alignItems: 'center',
                shadowColor: '#000',
                shadowOpacity: 0.05,
                shadowRadius: 16,
                shadowOffset: { width: 0, height: 6 },
                elevation: 2,
              }}>
                <LinearGradient
                  colors={['#00D89A', '#00D2FD']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={{
                    width: 90,
                    height: 90,
                    borderRadius: 45,
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginBottom: 28,
                  }}
                >
                  <Ionicons
                    name={
                      invitationStatus === 'unavailable'
                        ? 'chatbubbles-outline'
                        : 'cloud-offline-outline'
                    }
                    size={40}
                    color="#111111"
                  />
                </LinearGradient>

                <AppText
                  variant="selectionTitle"
                  style={{
                    textAlign: 'center',
                    fontSize: 25,
                    lineHeight: 32,
                    marginBottom: 12,
                  }}
                >
                  {invitationStatus === 'unavailable'
                    ? 'Conversation unavailable'
                    : 'Unable to load conversation'}
                </AppText>

                <AppText
                  variant="body"
                  tone="secondary"
                  style={{
                    textAlign: 'center',
                    lineHeight: 24,
                    marginBottom: 28,
                  }}
                >
                  {invitationStatus === 'unavailable'
                    ? 'This group conversation is no longer available.'
                    : "We couldn't check this conversation. Please try again later."}
                </AppText>

                <PrimaryButton
                  title="Back to Messages"
                  onPress={() => router.setParams({
                    notificationGroupId: '',
                    notificationCheck: '',
                  })}
                  style={{ width: '100%' }}
                />
              </View>
            )}
          </View>
        </View>
      ) : loading && !refreshing ? (
        <View style={[styles.fallback, { paddingTop: insets.top + SCREEN_HEADER_HEIGHT }]}>
          {listHeading}
          <View style={styles.state}>
            <ActivityIndicator color={colors.tertiaryText} />
          </View>
        </View>
      ) : error ? (
        <View style={[styles.fallback, { paddingTop: insets.top + SCREEN_HEADER_HEIGHT }]}>
          {listHeading}
          <View style={styles.state}>
            <Ionicons name="cloud-offline-outline" size={32} color={colors.tertiaryText} />
            <AppText variant="body" style={styles.stateText}>{error}</AppText>
            <Pressable onPress={() => void refresh()} accessibilityRole="button">
              <AppText variant="action">Try again</AppText>
            </Pressable>
          </View>
        </View>
      ) : (
        <Reanimated.FlatList
          onScroll={onHeaderScroll}
          scrollEventThrottle={16}
          data={unifiedConversations}
          ListHeaderComponent={
            <>
              {listHeading}
              {GROUP_DM_ENABLED ? <GroupDmInboxSection inbox={groupInbox} searchQuery={query} /> : null}
              {(!normalizedQuery || unifiedConversations.length > 0) ? (
                <AppText variant="sectionTitle" style={styles.conversationsHeading}>
                  Conversations
                </AppText>
              ) : null}
              {!normalizedQuery && unifiedConversations.length === 0 && !groupInbox.loading ? (
                <AppText variant="body" tone="secondary" style={styles.noConversationsHint}>
                  No conversations yet.
                </AppText>
              ) : null}
            </>
          }
          keyExtractor={(row) => row.kind === 'group' ? `group:${row.item.group.id}` : `direct:${row.item.conversation.id}`}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={[
            styles.list,
            { paddingTop: insets.top + SCREEN_HEADER_HEIGHT, paddingBottom: insets.bottom + 24 },
          ]}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => void refresh(true)}
              tintColor={colors.tertiaryText}
            />
          }
          renderItem={({ item: row }) => {
            if (row.kind === 'group') {
              const { group, unread, latest, senderName } = row.item;
              return (
                <IdentityRowCard
                  accessibilityLabel={`Open group conversation ${group.name}`}
                  onPress={() => router.push({
                    pathname: '/dm-group-conversation',
                    params: { groupId: group.id },
                  })}
                  style={styles.conversationCardLayout}>
                  <GroupAvatarStack
                    compact
                    members={groupAvatars[group.id]}
                  />
                  <View style={styles.rowContent}>
                    <View style={styles.conversationTitleRow}>
                      <AppText variant="selectionTitle" numberOfLines={1} style={[styles.name, styles.conversationName]}>
                        {group.name}
                      </AppText>
                      <AppText variant="caption" tone="tertiary" style={styles.conversationTime}>
                        {shortTime(latest?.created_at ?? group.created_at)}
                      </AppText>
                    </View>
                    <View style={styles.conversationPreviewRow}>
                      <AppText variant="body" tone="tertiary" numberOfLines={1} style={styles.conversationPreview}>
                        {latest
                          ? `${latest.sender_id === userId ? 'You' : senderName || 'Member'}: ${previewText(latest)}`
                          : 'No messages yet'}
                      </AppText>
                      {unread ? (
                        <View accessibilityLabel="Unread group message"
                          style={[styles.unreadDot, { backgroundColor: colors.accent }]} />
                      ) : null}
                    </View>
                  </View>
                </IdentityRowCard>
              );
            }

            const item = row.item;
            const name = item.profile?.displayName || item.profile?.username || 'Top 3 member';
            return (
              <IdentityRowCard
                accessibilityLabel={`Open conversation with ${name}`}
                onPress={() => router.push({
                  pathname: '/dm-conversation',
                  params: { conversationId: item.conversation.id },
                })}
                style={styles.conversationCardLayout}>
                <UserAvatar displayName={name} avatarUrl={item.profile?.avatarUrl} size={52} />
                <View style={styles.rowContent}>
                  <View style={styles.conversationTitleRow}>
                    <AppText variant="selectionTitle" numberOfLines={1} style={[styles.name, styles.conversationName]}>
                      {name}
                    </AppText>
                    <AppText variant="caption" tone="tertiary" style={styles.conversationTime}>
                      {shortTime(item.latest?.created_at ?? item.conversation.created_at)}
                    </AppText>
                  </View>
                  <View style={styles.conversationPreviewRow}>
                    <AppText variant="body" tone="tertiary" numberOfLines={1} style={styles.conversationPreview}>
                      {item.latest
                        ? `${item.latest.sender_id === userId ? 'You: ' : ''}${previewText(item.latest)}`
                        : 'Start a conversation'}
                    </AppText>
                    {item.unread ? (
                      <View accessibilityLabel="Unread message"
                        style={[styles.unreadDot, { backgroundColor: colors.accent }]} />
                    ) : null}
                  </View>
                </View>
              </IdentityRowCard>
            );
          }}
          ListFooterComponent={!normalizedQuery ? (
            <View>
              <View style={styles.suggestionsHeading}>
                <AppText variant="sectionTitle">Start a conversation</AppText>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="See all people you can message"
                  onPress={() => router.push('/dm-new-conversation')}
                  hitSlop={10}
                  style={({ pressed }) => [
                    styles.seeAllPill,
                    { backgroundColor: colors.border, opacity: pressed ? 0.75 : 1 },
                  ]}>
                  <AppText variant="label"><Text style={{ color: colors.accent }}>See all</Text></AppText>
                </Pressable>
              </View>
              {peopleLoading ? (
                <View style={styles.suggestionsState}>
                  <ActivityIndicator color={colors.tertiaryText} />
                </View>
              ) : peopleError ? (
                <AppText variant="body" tone="secondary" style={styles.suggestionsState}>
                  {peopleError}
                </AppText>
              ) : suggestedPeople.length ? (
                suggestedPeople.map((person) => {
                  const name = person.displayName || person.username;
                  return (
                    <Pressable
                      key={person.id}
                      accessibilityRole="button"
                      accessibilityLabel={`Start conversation with ${name}`}
                      disabled={openingPersonId !== null}
                      onPress={() => { void startConversation(person); }}
                      style={({ pressed }) => [
                        styles.row,
                        styles.suggestionCard,
                        { backgroundColor: colors.surface, opacity: pressed ? 0.8 : 1 },
                      ]}>
                      <UserAvatar displayName={name} avatarUrl={person.avatarUrl} size={52} />
                      <View style={styles.rowContent}>
                        <AppText variant="selectionTitle" numberOfLines={1} style={styles.name}>
                          {name}
                        </AppText>
                        <AppText variant="body" tone="secondary" numberOfLines={1}>
                          @{person.username}
                        </AppText>
                      </View>
                      {openingPersonId === person.id ? (
                        <ActivityIndicator color={colors.accent} />
                      ) : (
                        <Ionicons name="chatbubble-ellipses-outline" size={23} color={colors.accent} />
                      )}
                    </Pressable>
                  );
                })
              ) : (
                <AppText variant="body" tone="secondary" style={styles.suggestionsState}>
                  No additional mutual followers to message yet.
                </AppText>
              )}
            </View>
          ) : (
            <View style={styles.searchResults}>
              <AppText variant="sectionTitle">People you can message</AppText>
              {normalizedQuery.length < 2 ? (
                <AppText variant="body" tone="secondary">Enter at least 2 characters to find people.</AppText>
              ) : peopleLoading ? (
                <ActivityIndicator color={colors.tertiaryText} />
              ) : peopleError ? (
                <AppText variant="body" tone="secondary">{peopleError}</AppText>
              ) : matchingPeople.length ? (
                matchingPeople.map((person) => {
                  const name = person.displayName || person.username;
                  return (
                    <Pressable
                      key={person.id}
                      accessibilityRole="button"
                      accessibilityLabel={`Start conversation with ${name}`}
                      disabled={openingPersonId !== null}
                      onPress={() => { void startConversation(person); }}
                      style={[styles.row, styles.peopleRow, { borderBottomColor: colors.border }]}
                    >
                      <UserAvatar displayName={name} avatarUrl={person.avatarUrl} size={40} />
                      <View style={styles.rowContent}>
                        <AppText variant="label" numberOfLines={1}>{name}</AppText>
                        <AppText variant="body" tone="secondary" numberOfLines={1}>@{person.username}</AppText>
                      </View>
                      {openingPersonId === person.id ? (
                        <ActivityIndicator color={colors.accent} />
                      ) : (
                        <Ionicons name="chatbubble-ellipses-outline" size={22} color={colors.accent} />
                      )}
                    </Pressable>
                  );
                })
              ) : (
                <AppText variant="body" tone="secondary">No additional mutual followers match.</AppText>
              )}
              <AppText variant="sectionTitle" style={styles.messageSectionHeading}>Matching messages</AppText>
              {normalizedQuery.length < 2 ? (
                <AppText variant="body" tone="secondary">Enter at least 2 characters to search message text.</AppText>
              ) : searching ? (
                <ActivityIndicator color={colors.tertiaryText} />
              ) : searchError ? (
                <AppText variant="body" tone="secondary">{searchError}</AppText>
              ) : matchedMessages.length ? (
                matchedMessages.map((result) => (
                  <Pressable
                    key={result.message.id}
                    accessibilityRole="button"
                    accessibilityLabel={`Open matched message with ${result.otherName}`}
                    onPress={() => router.push({
                      pathname: '/dm-conversation',
                      params: {
                        conversationId: result.message.conversation_id,
                        focusMessageId: result.message.id,
                      },
                    })}
                    style={[styles.row, { borderBottomColor: colors.border, borderBottomWidth: StyleSheet.hairlineWidth }]}>
                    <UserAvatar displayName={result.otherName} avatarUrl={result.otherAvatarUrl ?? undefined} size={40} />
                    <View style={styles.rowContent}>
                      <AppText variant="label" numberOfLines={1}>{result.otherName}</AppText>
                      <AppText variant="body" tone="secondary" numberOfLines={2}>{result.message.body}</AppText>
                    </View>
                    <Ionicons name="chevron-forward" size={16} color={colors.tertiaryText} />
                  </Pressable>
                ))
              ) : (
                <AppText variant="body" tone="secondary">No matching messages.</AppText>
              )}
            </View>
          )}
          ListEmptyComponent={null}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  stickyHeader: { position: 'absolute', top: 0, left: 0, right: 0, zIndex: 30 },
  fallback: { flex: 1 },
  list: { paddingTop: 10, paddingBottom: 24 },
  searchWrapper: { paddingHorizontal: 20, paddingVertical: 10 },
  searchResults: { paddingHorizontal: 20, paddingTop: 20, paddingBottom: 24, gap: 14 },
  peopleRow: { paddingHorizontal: 0, borderBottomWidth: StyleSheet.hairlineWidth },
  messageSectionHeading: { marginTop: 10 },
  conversationsHeading: { paddingHorizontal: 20, paddingTop: 14, paddingBottom: 14 },
  noConversationsHint: { paddingHorizontal: 20, paddingBottom: 12 },
  suggestionsHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 14,
    gap: 12,
  },
  seeAllPill: {
    minHeight: 36,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  suggestionsState: { paddingHorizontal: 20, paddingVertical: 14 },
  row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 14, gap: 14 },
  conversationCardLayout: { marginHorizontal: 20 },
  suggestionCard: {
    marginHorizontal: 20,
    marginBottom: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    minHeight: 80,
    borderRadius: 18,
  },
  rowContent: { flex: 1, gap: 4 },
  name: { flexShrink: 1 },
  conversationTitleRow: { flexDirection: 'row', alignItems: 'baseline', gap: 10 },
  conversationName: { flex: 1, minWidth: 0 },
  conversationTime: { flexShrink: 0 },
  conversationPreviewRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  conversationPreview: { flex: 1, minWidth: 0, fontWeight: '400' },
  unreadDot: { width: 9, height: 9, borderRadius: 5 },
  state: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 28, gap: 14 },
  stateText: { textAlign: 'center' },
});
