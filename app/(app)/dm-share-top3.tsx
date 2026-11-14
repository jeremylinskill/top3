import ActionSheet from '@/components/action-sheet';
import AppText from '@/components/app-text';
import IdentityRowCard from '@/components/ui/identity-row-card';
import GroupAvatarStack from '@/components/ui/group-avatar-stack';
import PageHeader from '@/components/page-header';
import SearchInput from '@/components/search-input';
import ScreenHeader, { SCREEN_HEADER_HEIGHT } from '@/components/screen-header';
import UserAvatar from '@/components/user-avatar';
import { useAppColors } from '@/hooks/use-app-colors';
import { useHomeStickyHeader } from '@/hooks/use-home-sticky-header';
import { useAuth } from '@/hooks/use-auth';
import { DM_NAV_ENABLED, GROUP_DM_ENABLED } from '@/lib/dm-availability';
import { trackAnalyticsEvent } from '@/lib/analytics';
import {
  getDmSharedCollectionPreviews,
  listDmShareRecipientIds,
  shareDmCollection,
} from '@/lib/supabase/direct-messages';
import {
  getGroupMembers, listGroupConversations, listMyGroupMemberships, shareGroupCollection,
  type GroupConversation,
} from '@/lib/supabase/group-messages';
import { getProfilesByIds } from '@/lib/supabase/profiles';
import type { UserProfile } from '@/types/user-profile';
import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import Reanimated from 'react-native-reanimated';

export default function DmShareTop3Screen() {
  const colors = useAppColors();
  const insets = useSafeAreaInsets();
  const ignoreScroll = useCallback((_y: number) => {}, []);
  const ignoreScrolled = useCallback((_scrolled: boolean) => {}, []);
  const { scrollHandler: onHeaderScroll, headerStyle } =
    useHomeStickyHeader(ignoreScroll, ignoreScrolled);
  const { user } = useAuth();
  const { collectionId: rawCollectionId } = useLocalSearchParams<{
    collectionId?: string | string[];
  }>();
  const collectionId = typeof rawCollectionId === 'string' ? rawCollectionId : '';
  const [title, setTitle] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [recipients, setRecipients] = useState<UserProfile[]>([]);
  const [groups, setGroups] = useState<GroupConversation[]>([]);
  const [groupAvatars, setGroupAvatars] = useState<
    Record<string, {
      members: { id: string; displayName: string; avatarUrl?: string }[];
      extra: number;
    }>
  >({});
  const [groupsError, setGroupsError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [sendingTo, setSendingTo] = useState<string | null>(null);
  const [shareError, setShareError] = useState<string | null>(null);

  const normalizedQuery = searchQuery.trim().toLocaleLowerCase();

  const filteredRecipients = useMemo(
    () => recipients.filter((person) =>
      !normalizedQuery ||
      (person.displayName || '').toLocaleLowerCase().includes(normalizedQuery) ||
      person.username.toLocaleLowerCase().includes(normalizedQuery)
    ),
    [recipients, normalizedQuery]
  );

  const filteredGroups = useMemo(
    () => groups.filter((group) =>
      !normalizedQuery ||
      group.name.toLocaleLowerCase().includes(normalizedQuery)
    ),
    [groups, normalizedQuery]
  );

  useEffect(() => {
    let active = true;
    const currentUserId = user?.id ?? '';
    if (!DM_NAV_ENABLED || !currentUserId || !collectionId) {
      setLoading(false);
      setError('Sharing in Top 3 is not available.');
      return () => { active = false; };
    }
    setLoading(true);
    setError(null);
    setGroupsError(null);
    setGroups([]);
    void (async () => {
      try {
        const [previews, recipientIds] = await Promise.all([
          getDmSharedCollectionPreviews([collectionId]),
          listDmShareRecipientIds(),
        ]);
        if (!previews[collectionId]) throw new Error('This published Top 3 is unavailable.');
        const profiles = recipientIds.length ? await getProfilesByIds(recipientIds) : [];
        if (!active) return;
        const byId = new Map(profiles.map((p) => [p.id, p]));
        setTitle(previews[collectionId].title);
        setRecipients(recipientIds.map((id) => byId.get(id)).filter(
          (value): value is UserProfile => Boolean(value)
        ));
        if (GROUP_DM_ENABLED) {
          try {
            const memberships = await listMyGroupMemberships(currentUserId);
            const ids = memberships.filter((member) => member.status === 'accepted')
              .map((member) => member.group_id);
            const loadedGroups = await listGroupConversations(ids);
            if (active) setGroups(loadedGroups.sort((a, b) =>
              new Date(b.last_message_at || b.created_at).getTime() -
              new Date(a.last_message_at || a.created_at).getTime()
            ));
          } catch {
            // Do not prevent established one-to-one sharing if group lookup fails.
            if (active) setGroupsError('Unable to load group conversations.');
          }
        }
      } catch (cause) {
        if (active) setError(cause instanceof Error ? cause.message : 'Unable to load recipients.');
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, [collectionId, user?.id]);

  useEffect(() => {
    let active = true;
    setGroupAvatars({});

    if (!GROUP_DM_ENABLED || !groups.length) {
      return () => { active = false; };
    }

    void (async () => {
      try {
        const acceptedByGroup = new Map<string, string[]>();

        // Limit concurrent member requests; do not block recipient loading.
        for (let offset = 0; offset < groups.length; offset += 4) {
          const batch = await Promise.all(
            groups.slice(offset, offset + 4).map(async (group) => {
              try {
                const members = await getGroupMembers(group.id);
                return {
                  id: group.id,
                  ids: members
                    .filter((member) => member.status === 'accepted')
                    .map((member) => member.user_id),
                };
              } catch {
                return { id: group.id, ids: [] as string[] };
              }
            })
          );

          for (const entry of batch) {
            acceptedByGroup.set(entry.id, entry.ids);
          }
        }

        const ids = Array.from(new Set(
          Array.from(acceptedByGroup.values()).flat()
        ));
        const profiles = ids.length ? await getProfilesByIds(ids) : [];
        const byId = new Map(profiles.map((profile) => [profile.id, profile]));

        const next: typeof groupAvatars = {};

        for (const group of groups) {
          const acceptedIds = acceptedByGroup.get(group.id) ?? [];
          next[group.id] = {
            members: acceptedIds.slice(0, 4).map((id) => {
              const profile = byId.get(id);
              return {
                id,
                displayName: profile?.displayName || profile?.username || 'Member',
                avatarUrl: profile?.avatarUrl,
              };
            }),
            extra: Math.max(0, acceptedIds.length - 4),
          };
        }

        if (active) setGroupAvatars(next);
      } catch {
        // Avatar failures must not prevent sharing.
      }
    })();

    return () => { active = false; };
  }, [groups]);

  async function shareWith(recipient: UserProfile) {
    if (sendingTo || !user?.id || !DM_NAV_ENABLED) return;
    setSendingTo(recipient.id);
    try {
      const conversationId = await shareDmCollection(recipient.id, collectionId);
      trackAnalyticsEvent('collection_shared', { source: 'direct_message' });
      router.replace({
        pathname: '/dm-conversation',
        params: { conversationId },
      });
    } catch (cause) {
      setShareError(cause instanceof Error ? cause.message : 'Please try again.');
    } finally {
      setSendingTo(null);
    }
  }

  async function shareWithGroup(group: GroupConversation) {
    if (sendingTo || !user?.id || !GROUP_DM_ENABLED) return;
    setSendingTo(`group:${group.id}`);
    try {
      const groupId = await shareGroupCollection(group.id, collectionId);
      trackAnalyticsEvent('collection_shared', { source: 'group_message' });
      router.replace({ pathname: '/dm-group-conversation', params: { groupId } });
    } catch (cause) {
      setShareError(cause instanceof Error ? cause.message : 'Please try again.');
    } finally {
      setSendingTo(null);
    }
  }

  return (
    <SafeAreaView
      edges={['left', 'right', 'bottom']}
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
        />
      </Reanimated.View>
      <Reanimated.FlatList
        onScroll={onHeaderScroll}
        scrollEventThrottle={16}
        data={loading || error ? [] : filteredRecipients}
          keyExtractor={(recipient) => recipient.id}
          contentContainerStyle={[
            styles.list,
            { paddingTop: insets.top + SCREEN_HEADER_HEIGHT },
          ]}
          ListHeaderComponent={
            <>
              <View style={styles.pageHeading}>
                <PageHeader
                  title={title ? `Send ${title}` : 'Send Top 3'}
                  subtitle={
                    GROUP_DM_ENABLED
                      ? 'Choose a mutual follower or a group conversation.'
                      : 'Choose someone you mutually follow.'
                  }
                />
              </View>
              <View style={styles.searchContainer}>
                <SearchInput
                  borderless
                  value={searchQuery}
                  onChangeText={setSearchQuery}
                  onClear={() => setSearchQuery('')}
                  placeholder={GROUP_DM_ENABLED ? 'Search groups and people' : 'Search people'}
                  accessibilityLabel="Search eligible recipients"
                />
              </View>
              {!loading && !error && GROUP_DM_ENABLED ? (
            <View>
              {(!normalizedQuery || filteredGroups.length > 0) ? (
                <>
              <AppText variant="sectionTitle" style={styles.sectionHeading}>Groups</AppText>
              {groupsError ? (
                <AppText variant="body" tone="secondary" style={styles.groupError}>{groupsError}</AppText>
              ) : null}
              {!groups.length && !groupsError ? (
                <AppText variant="body" tone="secondary" style={styles.groupError}>
                  No group conversations yet.
                </AppText>
              ) : null}
              {filteredGroups.map((group) => (
                <IdentityRowCard key={group.id}
                  onPress={() => { void shareWithGroup(group); }}
                  disabled={sendingTo !== null}
                  accessibilityLabel={`Send Top 3 to group ${group.name}`}
                  >
                  <GroupAvatarStack
                    members={groupAvatars[group.id]?.members}
                    extra={groupAvatars[group.id]?.extra}
                  />
                  <View style={styles.recipientText}>
                    <AppText variant="headline" tone="primary" numberOfLines={1}>{group.name}</AppText>
                    <AppText variant="subtitle" tone="secondary">Group conversation</AppText>
                  </View>
                  <View style={[styles.sendPill, { backgroundColor: colors.secondarySurface }]}>
                    {sendingTo === `group:${group.id}` ? (
                      <ActivityIndicator color={colors.accent} size="small" />
                    ) : (
                      <>
                        <AppText variant="label" tone="accent">Send</AppText>
                      </>
                    )}
                  </View>
                </IdentityRowCard>
              ))}
                </>
              ) : null}
              {(!normalizedQuery || filteredRecipients.length > 0) ? (
                <AppText variant="sectionTitle" style={styles.sectionHeading}>People</AppText>
              ) : null}
            </View>
              ) : null}
            </>
          }
          renderItem={({ item }) => (
            <IdentityRowCard
              onPress={() => { void shareWith(item); }}
              disabled={sendingTo !== null}
              accessibilityLabel={`Send Top 3 to ${item.displayName || item.username}`}
              >
              <UserAvatar
                displayName={item.displayName || item.username}
                avatarUrl={item.avatarUrl}
                size={44}
              />
              <View style={styles.recipientText}>
                <AppText variant="headline" tone="primary" numberOfLines={1}>{item.displayName || item.username}</AppText>
                <AppText variant="subtitle" tone="secondary" numberOfLines={1}>@{item.username}</AppText>
              </View>
              <View style={[styles.sendPill, { backgroundColor: colors.secondarySurface }]}>
                {sendingTo === item.id ? (
                  <ActivityIndicator color={colors.accent} size="small" />
                ) : (
                  <>
                    <AppText variant="label" tone="accent">Send</AppText>
                  </>
                )}
              </View>
            </IdentityRowCard>
          )}
          ListEmptyComponent={
            loading ? (
              <View style={styles.center}>
                <ActivityIndicator color={colors.accent} />
              </View>
            ) : error ? (
              <View style={styles.center}>
                <AppText variant="body" tone="secondary" style={styles.centerText}>
                  {error}
                </AppText>
              </View>
            ) : filteredGroups.length ? null : (
              <View style={styles.emptyMessage}>
                <AppText variant="body" tone="secondary" style={styles.centerText}>
                  {normalizedQuery
                    ? 'No matching people or groups.'
                    : GROUP_DM_ENABLED
                      ? 'No mutual followers or group conversations available yet.'
                      : 'No mutual followers available to message yet.'}
                </AppText>
              </View>
            )
          }
      />
      <ActionSheet
        visible={shareError !== null}
        title="Unable to share Top 3"
        message={shareError ?? undefined}
        actions={[{ label: 'OK', onPress: () => setShareError(null) }]}
        onClose={() => setShareError(null)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  stickyHeader: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 30,
  },
  pageHeading: { marginHorizontal: -20 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 24 },
  centerText: { textAlign: 'center' },
  list: { paddingHorizontal: 20, paddingBottom: 24, flexGrow: 1 },
  recipientText: { flex: 1, minWidth: 0, gap: 2 },
  searchContainer: { marginBottom: 12 },
  sendPill: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    minWidth: 67,
  },
  groupAvatars: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  groupMemberAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  sectionHeading: { marginTop: 14, marginBottom: 4 },
  groupError: { paddingVertical: 8 },
  emptyMessage: { paddingVertical: 22, alignItems: 'center', justifyContent: 'center' },
});
