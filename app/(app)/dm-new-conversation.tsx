import AppText from '@/components/app-text';
import PageHeader from '@/components/page-header';
import ScreenHeader, { SCREEN_HEADER_HEIGHT } from '@/components/screen-header';
import SearchInput from '@/components/search-input';
import UserAvatar from '@/components/user-avatar';
import { useAppColors } from '@/hooks/use-app-colors';
import { useAuth } from '@/hooks/use-auth';
import { useHomeStickyHeader } from '@/hooks/use-home-sticky-header';
import { DM_NAV_ENABLED, GROUP_DM_ENABLED } from '@/lib/dm-availability';
import { getCachedDmRecipients, loadDmRecipientProfiles } from '@/lib/dm-recipient-profiles-cache';
import { openDmConversation } from '@/lib/supabase/direct-messages';
import type { UserProfile } from '@/types/user-profile';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import Reanimated from 'react-native-reanimated';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

export default function NewDmConversationScreen() {
  const colors = useAppColors();
  const insets = useSafeAreaInsets();
  const ignoreScroll = useCallback((_y: number) => {}, []);
  const ignoreScrolled = useCallback((_scrolled: boolean) => {}, []);
  const { scrollHandler: onHeaderScroll, headerStyle } =
    useHomeStickyHeader(ignoreScroll, ignoreScrolled);
  const { user } = useAuth();
  const userId = user?.id ?? '';
  const [people, setPeople] = useState<UserProfile[]>([]);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [openingId, setOpeningId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Reuse the existing server-validated mutual-follow recipient list; opening
  // a conversation is still independently guarded by dm_create_conversation.
  useFocusEffect(useCallback(() => {
    let active = true;
    if (!DM_NAV_ENABLED || !userId) {
      setPeople([]);
      setLoading(false);
      setError('Messaging is unavailable.');
      return () => { active = false; };
    }
    const cached = getCachedDmRecipients(userId);
    setPeople(cached ?? []);
    setLoading(cached === null);
    setError(null);
    void loadDmRecipientProfiles(userId).then((profiles) => {
      if (active) setPeople(profiles);
    }).catch((cause) => {
      if (active && cached === null) {
        setError(cause instanceof Error ? cause.message : 'Unable to load people.');
      }
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, [userId]));

  const filtered = useMemo(() => {
    const term = query.trim().toLocaleLowerCase();
    if (!term) return people;
    return people.filter((profile) =>
      (profile.displayName || '').toLocaleLowerCase().includes(term) ||
      profile.username.toLocaleLowerCase().includes(term)
    );
  }, [people, query]);

  async function startConversation(profile: UserProfile) {
    if (!DM_NAV_ENABLED || openingId || !userId) return;
    setOpeningId(profile.id);
    setError(null);
    try {
      const conversationId = await openDmConversation(profile.id);
      router.replace({
        pathname: '/dm-conversation',
        params: { conversationId },
      });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to open conversation.');
    } finally {
      setOpeningId(null);
    }
  }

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
        />
      </Reanimated.View>
      <Reanimated.FlatList
        data={loading ? [] : filtered}
        onScroll={onHeaderScroll}
        scrollEventThrottle={16}
        keyExtractor={(profile) => profile.id}
        contentContainerStyle={[
          styles.list,
          { paddingTop: insets.top + SCREEN_HEADER_HEIGHT, paddingBottom: insets.bottom + 24 },
          !loading && filtered.length === 0 ? styles.emptyList : null,
        ]}
        keyboardShouldPersistTaps="handled"
        ListHeaderComponent={
          <>
            <PageHeader
              title="New Message"
              subtitle="Message people who follow you back."
            />
            <View style={styles.searchWrapper}>
              <SearchInput
                borderless
                value={query}
                onChangeText={setQuery}
                onClear={() => setQuery('')}
                placeholder="Search people you follow"
                accessibilityLabel="Search people to message"
              />
            </View>
            <View style={styles.intro}>
              {GROUP_DM_ENABLED ? (
                <Pressable accessibilityRole="button" accessibilityLabel="Create a group conversation"
                  onPress={() => router.push('/dm-new-group')}
                  style={({ pressed }) => [styles.newGroup, { backgroundColor: colors.surface, opacity: pressed ? 0.8 : 1 }]}>
                  <LinearGradient
                    colors={['#00D89A', '#00D2FD']}
                    start={{ x: 0.5, y: 0 }}
                    end={{ x: 0.5, y: 1 }}
                    style={styles.groupAvatar}>
                    <Ionicons name="people" size={25} color="#000000" />
                  </LinearGradient>
                  <View style={styles.profileText}>
                    <AppText variant="selectionTitle">New Group</AppText>
                    <AppText variant="body" tone="secondary">Invite 2–9 mutual followers</AppText>
                  </View>
                  <Ionicons name="chevron-forward" size={20} color={colors.tertiaryText} />
                </Pressable>
              ) : null}
            </View>
            {error ? (
              <AppText variant="body" tone="secondary" style={styles.error}>{error}</AppText>
            ) : null}
          </>
        }
        renderItem={({ item }) => {
          const name = item.displayName || item.username;
          return (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Start conversation with ${name}`}
              disabled={openingId !== null}
              onPress={() => { void startConversation(item); }}
              style={({ pressed }) => [styles.row, { backgroundColor: colors.surface, opacity: pressed ? 0.8 : 1 }]}>
              <UserAvatar displayName={name} avatarUrl={item.avatarUrl} size={52} />
              <View style={styles.profileText}>
                <AppText variant="selectionTitle" numberOfLines={1}>{name}</AppText>
                <AppText variant="body" tone="secondary" numberOfLines={1}>@{item.username}</AppText>
              </View>
              {openingId === item.id ? (
                <ActivityIndicator color={colors.accent} />
              ) : (
                <Ionicons name="chevron-forward" color={colors.tertiaryText} size={18} />
              )}
            </Pressable>
          );
        }}
        ListEmptyComponent={
          <View style={styles.state}>
            {loading ? (
              <ActivityIndicator color={colors.accent} />
            ) : (
              <>
                <Ionicons name="people-outline" size={36} color={colors.tertiaryText} />
                <AppText variant="body" tone="secondary" style={styles.emptyText}>
                  {query.trim() ? 'No matching people.' : 'No mutual followers available to message yet.'}
                </AppText>
              </>
            )}
          </View>
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  stickyHeader: { position: 'absolute', top: 0, left: 0, right: 0, zIndex: 30 },
  searchWrapper: { paddingHorizontal: 20, paddingVertical: 10 },
  intro: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 12, gap: 12 },
  error: { paddingHorizontal: 20, paddingBottom: 10 },
  state: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 28, gap: 14 },
  emptyText: { textAlign: 'center' },
  list: { paddingBottom: 24 },
  emptyList: { flexGrow: 1 },
  row: {
    flexDirection: 'row', alignItems: 'center', gap: 14,
    marginHorizontal: 20, marginBottom: 12, paddingHorizontal: 16,
    paddingVertical: 12, minHeight: 80, borderRadius: 18,
  },
  profileText: { flex: 1, gap: 4 },
  newGroup: {
    flexDirection: 'row', alignItems: 'center', gap: 14,
    borderRadius: 18, paddingHorizontal: 16, paddingVertical: 12, minHeight: 80,
  },
  groupAvatar: {
    width: 52, height: 52, borderRadius: 26,
    alignItems: 'center', justifyContent: 'center',
  },
});
