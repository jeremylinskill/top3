import AppText from '@/components/app-text';
import PrimaryButton from '@/components/primary-button';
import PageHeader from '@/components/page-header';
import ScreenHeader, { SCREEN_HEADER_HEIGHT } from '@/components/screen-header';
import SearchInput from '@/components/search-input';
import UserAvatar from '@/components/user-avatar';
import { useAppColors } from '@/hooks/use-app-colors';
import { useAuth } from '@/hooks/use-auth';
import { useHomeStickyHeader } from '@/hooks/use-home-sticky-header';
import { GROUP_DM_ENABLED } from '@/lib/dm-availability';
import { listDmShareRecipientIds } from '@/lib/supabase/direct-messages';
import { createGroup } from '@/lib/supabase/group-messages';
import { getProfilesByIds } from '@/lib/supabase/profiles';
import type { UserProfile } from '@/types/user-profile';
import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import Reanimated from 'react-native-reanimated';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

export default function NewDmGroupScreen() {
  const colors = useAppColors();
  const insets = useSafeAreaInsets();
  const ignoreScroll = useCallback((_y: number) => {}, []);
  const ignoreScrolled = useCallback((_scrolled: boolean) => {}, []);
  const { scrollHandler: onHeaderScroll, headerStyle } =
    useHomeStickyHeader(ignoreScroll, ignoreScrolled);
  const { user } = useAuth();
  const userId = user?.id ?? '';
  const [name, setName] = useState('');
  const [query, setQuery] = useState('');
  const [people, setPeople] = useState<UserProfile[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useFocusEffect(useCallback(() => {
    let active = true;
    if (!GROUP_DM_ENABLED || !userId) {
      setLoading(false);
      setError('Group messaging is unavailable.');
      return () => { active = false; };
    }
    setLoading(true);
    setError(null);
    void (async () => {
      try {
        const ids = await listDmShareRecipientIds();
        const profiles = ids.length ? await getProfilesByIds(ids) : [];
        if (!active) return;
        const byId = new Map(profiles.map((person) => [person.id, person]));
        setPeople(ids.map((id) => byId.get(id)).filter(
          (person): person is UserProfile => Boolean(person)
        ).sort((a, b) =>
          (a.displayName || a.username).localeCompare(b.displayName || b.username)
        ));
      } catch (cause) {
        if (active) setError(cause instanceof Error ? cause.message : 'Unable to load people.');
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, [userId]));

  const filtered = useMemo(() => {
    const term = query.trim().toLocaleLowerCase();
    if (!term) return people;
    return people.filter((person) =>
      (person.displayName || '').toLocaleLowerCase().includes(term) ||
      person.username.toLocaleLowerCase().includes(term)
    );
  }, [people, query]);

  const groupName = name.trim();
  const canCreate = GROUP_DM_ENABLED && !loading && !creating &&
    groupName.length > 0 && groupName.length <= 80 &&
    selectedIds.length >= 2 && selectedIds.length <= 9;

  function togglePerson(id: string) {
    if (creating) return;
    setError(null);
    setSelectedIds((ids) => ids.includes(id)
      ? ids.filter((selected) => selected !== id)
      : ids.length < 9 ? [...ids, id] : ids
    );
  }

  async function submit() {
    if (!canCreate) return;
    setCreating(true);
    setError(null);
    try {
      const groupId = await createGroup(groupName, selectedIds);
      router.replace({ pathname: '/dm-group-conversation', params: { groupId } });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to create the group.');
    } finally {
      setCreating(false);
    }
  }

  return (
    <SafeAreaView edges={['left', 'right', 'bottom']}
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
      {!GROUP_DM_ENABLED ? (
        <View style={styles.state}>
          <AppText variant="body" tone="secondary">Group messaging is unavailable.</AppText>
        </View>
      ) : (
        <>
          <Reanimated.FlatList
            data={loading ? [] : filtered}
            onScroll={onHeaderScroll}
            scrollEventThrottle={16}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            keyExtractor={(person) => person.id}
            style={styles.peopleList}
            contentContainerStyle={[
              styles.list,
              {
                paddingTop: insets.top + SCREEN_HEADER_HEIGHT,
                paddingBottom: insets.bottom + 24,
              },
            ]}
            ListHeaderComponent={
              <>
                <PageHeader
                  title="New Group"
                  subtitle="Invite 2–9 mutual followers. Everyone must accept."
                />
                <View style={styles.fields}>
            <TextInput
              value={name}
              onChangeText={setName}
              maxLength={80}
              placeholder="Give your group a name"
              placeholderTextColor={colors.tertiaryText}
              accessibilityLabel="Group name"
              style={[styles.nameInput, { color: colors.text, backgroundColor: colors.surface }]}
            />
            <SearchInput borderless value={query} onChangeText={setQuery}
              onClear={() => setQuery('')} placeholder="Search mutual followers"
              accessibilityLabel="Search mutual followers" />
            <AppText variant="body" tone="secondary">
              Invite people you follow who follow you back.
            </AppText>
            <AppText variant="body">
              {selectedIds.length} of 9 selected · 2 minimum
            </AppText>
            {error ? <AppText variant="body" style={{ color: colors.accent }}>{error}</AppText> : null}
                </View>
              </>
            }
            renderItem={({ item }) => {
                const displayName = item.displayName || item.username;
                const selected = selectedIds.includes(item.id);
                return (
                  <Pressable
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: selected, disabled: creating || (!selected && selectedIds.length >= 9) }}
                    accessibilityLabel={`Invite ${displayName}`}
                    disabled={creating || (!selected && selectedIds.length >= 9)}
                    onPress={() => togglePerson(item.id)}
                    style={[styles.row, { backgroundColor: colors.surface }]}>
                    <UserAvatar displayName={displayName} avatarUrl={item.avatarUrl} size={52} />
                    <View style={styles.profileText}>
                      <AppText variant="selectionTitle" numberOfLines={1}>{displayName}</AppText>
                      <AppText variant="body" tone="secondary" numberOfLines={1}>
                        @{item.username}
                      </AppText>
                    </View>
                    <Ionicons name={selected ? 'checkbox' : 'square-outline'}
                      size={24} color={selected ? colors.accent : colors.secondaryText} />
                  </Pressable>
                );
              }}
            ListEmptyComponent={
              loading ? (
                <View style={styles.state}>
                  <ActivityIndicator color={colors.accent} />
                </View>
              ) : (
                <View style={styles.state}>
                  <AppText variant="body" tone="secondary" style={styles.centerText}>
                    {query.trim() ? 'No matching mutual followers.' : 'No mutual followers available yet.'}
                  </AppText>
                </View>
              )
            }
          />
          <View style={[styles.footer, { borderTopColor: colors.border }]}>
            <PrimaryButton
              title={creating ? 'Creating Group…' : 'Create Group'}
              onPress={() => void submit()}
              disabled={!canCreate}
            />
          </View>
        </>
      )}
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
  peopleList: { flex: 1 },
  fields: {
    paddingHorizontal: 20,
    paddingTop: 0,
    paddingBottom: 16,
    gap: 14,
  },
  nameInput: { borderRadius: 12, minHeight: 50, paddingHorizontal: 14, fontSize: 16 },
  state: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 25, paddingVertical: 22 },
  centerText: { textAlign: 'center' },
  list: { flexGrow: 1, paddingBottom: 24 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginHorizontal: 20,
    marginBottom: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    minHeight: 80,
    borderRadius: 18,
  },
  profileText: { flex: 1, gap: 3 },
  footer: { padding: 16, borderTopWidth: StyleSheet.hairlineWidth },
});
