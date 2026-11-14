import DmMessageBubble from '@/components/dm-message-bubble';
import MessageReactionChips from '@/components/message-reaction-chips';
import MessageReactionPicker, { type MessageReaction } from '@/components/message-reaction-picker';
import { useMessageReactions } from '@/hooks/use-message-reactions';
import { setMessageReaction } from '@/lib/supabase/message-reactions';
import DmMessageComposer from '@/components/dm-message-composer';
import ActionSheet, { type ActionSheetAction } from '@/components/action-sheet';
import AppText from '@/components/app-text';
import GroupAvatarStack from '@/components/ui/group-avatar-stack';
import ScreenHeader, { SCREEN_HEADER_HEIGHT } from '@/components/screen-header';
import { useBlock } from '@/context/block-context';
import { useAppColors } from '@/hooks/use-app-colors';
import { useHomeStickyHeader } from '@/hooks/use-home-sticky-header';
import { useAuth } from '@/hooks/use-auth';
import { GROUP_DM_ENABLED } from '@/lib/dm-availability';
import { supabase } from '@/lib/supabase';
import {
  getDmSharedCollectionPreviews, type DmSharedCollectionPreview,
} from '@/lib/supabase/direct-messages';
import {
  deleteGroupMessage, getGroupConversation, getGroupMembers, leaveGroup, listGroupMessages,
  markGroupRead, sendGroupMessage, type GroupMessage,
} from '@/lib/supabase/group-messages';
import { getProfilesByIds } from '@/lib/supabase/profiles';
import { subscribeToTableChanges } from '@/lib/supabase/realtime';
import { createUserReport, type ReportReason } from '@/lib/supabase/reports';
import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator, Alert, AppState, FlatList, KeyboardAvoidingView,
  Pressable, RefreshControl, Share, StyleSheet, View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import Reanimated from 'react-native-reanimated';

const REPORT_REASONS: { label: string; reason: ReportReason }[] = [
  { label: 'Spam', reason: 'spam' },
  { label: 'Harassment or bullying', reason: 'harassment' },
  { label: 'Hate or abusive content', reason: 'hate_or_abuse' },
  { label: 'Inappropriate content', reason: 'inappropriate_content' },
  { label: 'Other', reason: 'other' },
];

type SheetState =
  | { type: 'options' }
  | { type: 'leave' }
  | { type: 'message'; message: GroupMessage }
  | { type: 'confirmDeleteMessage'; message: GroupMessage }
  | { type: 'report'; userId: string }
  | { type: 'block'; userId: string }
  | { type: 'feedback'; title: string; message: string }
  | null;

export default function GroupDmConversationScreen() {
  const colors = useAppColors();
  const insets = useSafeAreaInsets();
  const ignoreScroll = useCallback((_y: number) => {}, []);
  const ignoreScrolled = useCallback((_scrolled: boolean) => {}, []);
  const { scrollHandler: onHeaderScroll, headerStyle } =
    useHomeStickyHeader(ignoreScroll, ignoreScrolled);
  const { user } = useAuth();
  const { blockUser } = useBlock();
  const { groupId, focusMessageId } = useLocalSearchParams<{
    groupId?: string | string[];
    focusMessageId?: string | string[];
  }>();
  const id = GROUP_DM_ENABLED && typeof groupId === 'string' ? groupId : '';
  const focusedId = typeof focusMessageId === 'string' ? focusMessageId : '';
  const userId = user?.id ?? '';
  const [name, setName] = useState('');
  const [memberSummary, setMemberSummary] = useState('');
  const [senderNames, setSenderNames] = useState<Record<string, string>>({});
  const [joinedMembers, setJoinedMembers] = useState<
    { id: string; displayName: string; avatarUrl?: string }[]
  >([]);
  const [messages, setMessages] = useState<GroupMessage[]>([]);
  const { reactions, refreshReactions } = useMessageReactions(
    'group', messages, userId
  );
  const [sharedPreviews, setSharedPreviews] = useState<Record<string, DmSharedCollectionPreview>>({});
  const [draft, setDraft] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [sending, setSending] = useState(false);
  const [available, setAvailable] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sheet, setSheet] = useState<SheetState>(null);
  const [sheetBusy, setSheetBusy] = useState(false);
  const [reactionBusy, setReactionBusy] = useState(false);
  const [viewing, setViewing] = useState(false);
  const generation = useRef(0);
  const listRef = useRef<FlatList<GroupMessage>>(null);

  const refresh = useCallback(async (pull = false, silent = false) => {
    const current = ++generation.current;
    if (!id || !userId) {
      setAvailable(false); setLoading(false); setError('Group unavailable.');
      return;
    }
    if (pull) setRefreshing(true);
    else if (!silent) setLoading(true);
    if (!silent) setError(null);
    try {
      const [group, members] = await Promise.all([
        getGroupConversation(id), getGroupMembers(id),
      ]);
      if (!group || !members.some((m) => m.user_id === userId && m.status === 'accepted')) {
        throw new Error('Group unavailable.');
      }
      const page = focusedId
        ? await (async () => {
            const { data, error: pageError } = await supabase.rpc(
              'dm_group_messages_from', {
                p_group_id: id, p_message_id: focusedId, p_limit: 50,
              }
            );
            if (pageError) throw pageError;
            if (!Array.isArray(data) || !data.length) {
              throw new Error('This message is no longer available.');
            }
            return data as GroupMessage[];
          })()
        : await listGroupMessages(id, 50);
      // The caller's published-collection RLS controls which forwarded Top 3s
      // can still be previewed. Never reveal titles for revoked/private lists.
      let previews: Record<string, DmSharedCollectionPreview> = {};
      try {
        previews = await getDmSharedCollectionPreviews(
          page.map((message) => message.shared_collection_id ?? '').filter(Boolean)
        );
      } catch {
        // A preview failure must not prevent normal group messages loading.
      }
      const profileIds = Array.from(new Set([
        ...members.map((member) => member.user_id), ...page.map((message) => message.sender_id),
      ]));
      let names: Record<string, string> = {};
      let profiles: Awaited<ReturnType<typeof getProfilesByIds>> = [];
      try {
        profiles = profileIds.length ? await getProfilesByIds(profileIds) : [];
        names = Object.fromEntries(profiles.map((profile) => [
          profile.id, profile.displayName || profile.username,
        ]));
      } catch {
        // Messages are still readable even if a profile lookup fails.
      }
      if (current !== generation.current) return;
      setName(group.name);
      setMessages(page);
      setSharedPreviews(previews);
      setSenderNames(names);
      const profileById = new Map(profiles.map((profile) => [profile.id, profile]));
      setJoinedMembers(
        members.filter((member) => member.status === 'accepted').map((member) => {
          const profile = profileById.get(member.user_id);
          return {
            id: member.user_id,
            displayName: profile?.displayName || profile?.username || 'Member',
            avatarUrl: profile?.avatarUrl,
          };
        })
      );
      setMemberSummary(`${members.filter((m) => m.status === 'accepted').length} joined · ${
        members.filter((m) => m.status === 'invited').length
      } invited`);
      setAvailable(true);
      setError(null);
    } catch (cause) {
      if (current !== generation.current) return;
      if (!silent) {
        setAvailable(false);
        setError(cause instanceof Error ? cause.message : 'Unable to open group.');
      }
    } finally {
      if (current === generation.current) {
        setLoading(false); setRefreshing(false);
      }
    }
  }, [id, userId, focusedId]);

  useFocusEffect(useCallback(() => {
    let active = true;
    let pending: ReturnType<typeof setTimeout> | null = null;
    setViewing(AppState.currentState === 'active');

    const scheduleRefresh = () => {
      if (!active || AppState.currentState !== 'active') return;
      if (pending !== null) clearTimeout(pending);
      pending = setTimeout(() => {
        pending = null;
        if (active) void refresh(false, true);
      }, 150);
    };

    // Stream only participant-visible metadata. The message body is fetched
    // with dm_group_messages SELECT RLS, never sent in Realtime events.
    const unsubscribe = id && userId && GROUP_DM_ENABLED
      ? subscribeToTableChanges({
        channelName: `dm-group-conversation-${id}`,
        table: 'dm_group_conversations',
        filter: `id=eq.${id}`,
        events: ['UPDATE'],
        onChange: scheduleRefresh,
        onSubscribed: scheduleRefresh,
      })
      : () => {};

    const appState = AppState.addEventListener('change', (state) => {
      setViewing(active && state === 'active');
      if (state === 'active') scheduleRefresh();
    });
    void refresh();
    return () => {
      active = false;
      if (pending !== null) clearTimeout(pending);
      generation.current += 1;
      setViewing(false);
      unsubscribe();
      appState.remove();
    };
  }, [id, userId, refresh]));

  // Message IDs are validated by the server before advancing a read position.
  useEffect(() => {
    if (!viewing || loading || !available || !messages.length) return;
    const latest = messages[messages.length - 1];
    void markGroupRead(id, latest.id).catch(() => {
      // Keep unread state on error; next focus retries.
    });
  }, [viewing, loading, available, messages, id]);

  async function send() {
    const body = draft.trim();
    if (!available || sending || !body || body.length > 2000) return;
    setSending(true);
    try {
      await sendGroupMessage(id, body);
      setDraft('');
      await refresh(false, true);
      if (focusedId) router.setParams({ focusMessageId: '' });
      else listRef.current?.scrollToEnd({ animated: true });
    } catch (cause) {
      setSheet({ type: 'feedback', title: 'Unable to send message',
        message: cause instanceof Error ? cause.message : 'Please try again.' });
    } finally {
      setSending(false);
    }
  }

  async function confirmLeave() {
    if (sheetBusy) return;
    setSheetBusy(true);
    try {
      await leaveGroup(id);
      setSheet(null);
      router.replace('/messages');
    } catch (cause) {
      setSheet({ type: 'feedback', title: 'Unable to leave group',
        message: cause instanceof Error ? cause.message : 'Please try again.' });
    } finally {
      setSheetBusy(false);
    }
  }

  async function reportSender(reportedUserId: string, reason: ReportReason) {
    if (sheetBusy || !userId || reportedUserId === userId) return;
    setSheetBusy(true);
    try {
      await createUserReport({ reporterId: userId, reportedUserId, reason });
      setSheet({ type: 'feedback', title: 'Report submitted',
        message: 'Thank you. Your report has been sent for review.' });
    } catch {
      setSheet({ type: 'feedback', title: 'Unable to report user', message: 'Please try again.' });
    } finally {
      setSheetBusy(false);
    }
  }

  async function confirmBlock(blockedUserId: string) {
    if (sheetBusy || !userId || blockedUserId === userId) return;
    setSheetBusy(true);
    try {
      await blockUser(blockedUserId);
      setSheet(null);
      router.replace('/messages');
    } catch {
      setSheet({ type: 'feedback', title: 'Unable to block user', message: 'Please try again.' });
    } finally {
      setSheetBusy(false);
    }
  }

  async function confirmDeleteMessage(message: GroupMessage) {
    if (
      sheetBusy ||
      !available ||
      message.group_id !== id ||
      message.sender_id !== userId ||
      message.deleted_at
    ) return;

    setSheetBusy(true);
    try {
      await deleteGroupMessage(message.id);

      setSheet(null);

      // Update the local view immediately.
      setMessages((previous) => previous.map((item) =>
        item.id === message.id
          ? {
              ...item,
              body: 'Message deleted',
              shared_collection_id: null,
              deleted_at: new Date().toISOString(),
            }
          : item
      ));

      await refresh(false, true);
    } catch (cause) {
      setSheet({
        type: 'feedback',
        title: 'Unable to delete message',
        message: cause instanceof Error
          ? cause.message
          : 'Please try again.',
      });
    } finally {
      setSheetBusy(false);
    }
  }

  const handleReactionSelect = async (
    message: GroupMessage,
    reaction: MessageReaction
  ) => {
    if (reactionBusy || message.deleted_at) return;

    const selected = reactions.find(
      (row) => row.group_message_id === message.id && row.user_id === userId
    )?.emoji;

    setReactionBusy(true);
    try {
      await setMessageReaction(
        'group',
        message.id,
        selected === reaction ? null : reaction
      );
      setSheet(null);
      await refreshReactions().catch(() => {});
    } catch {
      Alert.alert('Unable to react', 'Please try again.');
    } finally {
      setReactionBusy(false);
    }
  };

  const closeSheet = () => setSheet(null);
  const cancel: ActionSheetAction = { label: 'Cancel', variant: 'cancel', onPress: closeSheet };
  let sheetTitle: string | undefined;
  let sheetMessage: string | undefined;
  let sheetActions: ActionSheetAction[] = [];
  switch (sheet?.type) {
    case 'options':
      sheetTitle = 'Group options';
      sheetActions = [
        { label: 'Group Details', onPress: () => {
          setSheet(null);
          router.push({ pathname: '/dm-group-details', params: { groupId: id } });
        } },
        cancel,
      ];
      break;
    case 'leave':
      sheetTitle = 'Leave this group?';
      sheetMessage = 'You will lose access to this conversation and its messages.';
      sheetActions = [
        { label: 'Leave Group', variant: 'destructive', onPress: () => { void confirmLeave(); } },
        cancel,
      ];
      break;
    case 'message': {
      const selectedMessage = sheet.message;
      sheetTitle = 'Message options';
      sheetActions = [
        { label: 'Copy or Share', onPress: () => {
          const content = selectedMessage.body;
          setSheet(null);
          // Match the existing DM sheet: allow it to dismiss on iOS before
          // presenting the native share sheet.
          setTimeout(() => {
            void Share.share({ message: content }).catch(() => {
              setSheet({ type: 'feedback', title: 'Unable to share', message: 'Please try again.' });
            });
          }, 350);
        } },
        ...(selectedMessage.sender_id !== userId ? [
          { label: 'Report Sender', onPress: () => setSheet({ type: 'report', userId: selectedMessage.sender_id }) } satisfies ActionSheetAction,
          { label: 'Block Sender', variant: 'destructive', onPress: () => setSheet({ type: 'block', userId: selectedMessage.sender_id }) } satisfies ActionSheetAction,
        ] : []),
        ...(selectedMessage.sender_id === userId &&
        !selectedMessage.deleted_at ? [
          {
            label: 'Delete Message',
            variant: 'destructive',
            onPress: () => setSheet({
              type: 'confirmDeleteMessage',
              message: selectedMessage,
            }),
          } satisfies ActionSheetAction,
        ] : []),
        cancel,
      ];
      break;
    }
    case 'confirmDeleteMessage': {
      const target = sheet.message;
      sheetTitle = 'Delete this message?';
      sheetMessage =
        'This replaces the message with "Message deleted" for everyone in the group.';
      sheetActions = [
        {
          label: 'Delete Message',
          variant: 'destructive',
          onPress: () => { void confirmDeleteMessage(target); },
        },
        cancel,
      ];
      break;
    }
    case 'report': {
      const reportedUserId = sheet.userId;
      sheetTitle = 'Report user';
      sheetMessage = 'Why are you reporting this member?';
      sheetActions = [
        ...REPORT_REASONS.map(({ label, reason }): ActionSheetAction => ({
          label, onPress: () => { void reportSender(reportedUserId, reason); },
        })),
        cancel,
      ];
      break;
    }
    case 'block': {
      const blockedUserId = sheet.userId;
      sheetTitle = 'Block this member?';
      sheetMessage = 'You will no longer be able to exchange group messages while this block exists.';
      sheetActions = [
        { label: 'Block User', variant: 'destructive', onPress: () => { void confirmBlock(blockedUserId); } },
        cancel,
      ];
      break;
    }
    case 'feedback':
      sheetTitle = sheet.title;
      sheetMessage = sheet.message;
      sheetActions = [{ label: 'OK', onPress: closeSheet }];
      break;
  }

  const canSend = available && !sending && !!draft.trim() && draft.trim().length <= 2000;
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
          rightIconName={available ? 'ellipsis-horizontal' : undefined}
          onRightPress={() => setSheet({ type: 'options' })}
          rightAccessibilityLabel="Group options"
          overlay
          featheredBackdrop
          androidStatusBarGlass
        />
      </Reanimated.View>
      <KeyboardAvoidingView
        style={styles.content}
        behavior="padding">
        {loading && !refreshing ? (
          <View style={styles.state}><ActivityIndicator color={colors.tertiaryText} /></View>
        ) : error ? (
          <View style={styles.state}>
            {error === 'Group unavailable.' ? (
              <>
                <AppText variant="selectionTitle" style={styles.centerText}>
                  Conversation unavailable
                </AppText>
                <AppText variant="body" style={styles.centerText}>
                  This group conversation is no longer available.
                </AppText>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => router.replace('/messages')}
                >
                  <AppText variant="action">Back to Messages</AppText>
                </Pressable>
              </>
            ) : (
              <>
                <AppText variant="body" style={styles.centerText}>{error}</AppText>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => void refresh()}
                >
                  <AppText variant="action">Try again</AppText>
                </Pressable>
              </>
            )}
          </View>
        ) : (
          <>
            <Reanimated.FlatList
              onScroll={onHeaderScroll}
              scrollEventThrottle={16}
              ListHeaderComponent={
                <>
                <Pressable accessibilityRole="button"
                  accessibilityLabel={`View details and members of ${name}`}
                  onPress={() => router.push({ pathname: '/dm-group-details', params: { groupId: id } })}
                  style={[styles.header, styles.detailsLink]}>
                  <GroupAvatarStack
                    members={joinedMembers}
                    extra={Math.max(0, joinedMembers.length - 4)}
                  />
                  <View style={styles.detailsTitle}>
                    <AppText variant="selectionTitle" numberOfLines={2}>{name}</AppText>
                    <AppText variant="body" tone="secondary" numberOfLines={1}>{memberSummary}</AppText>
                  </View>
                  <Ionicons name="chevron-forward" size={20} color={colors.tertiaryText} />
                </Pressable>
                {focusedId ? (
                  <Pressable accessibilityRole="button"
                    accessibilityLabel="Jump to latest messages"
                    onPress={() => router.setParams({ focusMessageId: '' })}
                    style={{ alignSelf: 'center', padding: 12 }}>
                    <AppText variant="action">Jump to latest</AppText>
                  </Pressable>
                ) : null}
                </>
              }
              ref={listRef}
              data={messages}
              keyExtractor={(item) => item.id}
              style={styles.list}
              contentContainerStyle={[
                styles.listContent,
                { paddingTop: insets.top + SCREEN_HEADER_HEIGHT },
              ]}
              keyboardShouldPersistTaps="handled"
              onContentSizeChange={() => {
                if (!focusedId) listRef.current?.scrollToEnd({ animated: false });
              }}
              refreshControl={
                <RefreshControl refreshing={refreshing} onRefresh={() => {
                  void refresh(true)
                    .then(() => refreshReactions())
                    .catch(() => {});
                }}
                  tintColor={colors.tertiaryText} />
              }
              renderItem={({ item }) => {
                const own = item.sender_id === userId;
                return (
                  <View style={{ width: '100%' }}>
                    <View style={[styles.messageRow, own && styles.ownMessageRow]}>
                    <DmMessageBubble
                      own={own}
                      deleted={!!item.deleted_at}
                      focused={item.id === focusedId}
                      accessibilityRole="button"
                      accessibilityLabel={item.deleted_at ? 'Message deleted' : item.shared_collection_id && sharedPreviews[item.shared_collection_id]
                        ? `Open shared Top 3: ${sharedPreviews[item.shared_collection_id].title}`
                        : `${senderNames[item.sender_id] || 'Member'} message options`}
                      accessibilityHint={item.shared_collection_id && sharedPreviews[item.shared_collection_id]
                        ? 'Tap to view Top 3, or long press for message options'
                        : 'Tap or long press for copy, report, or block options'}
                      onPress={() => {
                        if (item.shared_collection_id && sharedPreviews[item.shared_collection_id]) {
                          router.push({
                            pathname: '/published-top3',
                            params: { postId: `post-${item.shared_collection_id}` },
                          });
                        } else {
                          setSheet({ type: 'message', message: item });
                        }
                      }}
                      onLongPress={() => {
                        if (!item.deleted_at) {
                          setSheet({ type: 'message', message: item });
                        }
                      }}
                      disabled={!!item.deleted_at}
                    >
                      {!own ? (
                        <AppText variant="caption" tone="secondary" style={styles.senderName}>
                          {senderNames[item.sender_id] || 'Group member'}
                        </AppText>
                      ) : null}
                      {item.deleted_at ? (
                        <AppText
                          variant="body"
                          tone="secondary"
                          style={{ fontStyle: 'italic' }}>
                          Message deleted
                        </AppText>
                      ) : item.shared_collection_id ? (
                        <View style={styles.sharedCollection}>
                          <AppText variant="body" tone={own ? 'onPrimary' : 'primary'}>
                            {item.body}
                          </AppText>
                          <AppText variant="label" tone={own ? 'onPrimary' : 'primary'}>
                            {sharedPreviews[item.shared_collection_id]?.title || 'This Top 3 is unavailable'}
                          </AppText>
                          {sharedPreviews[item.shared_collection_id] ? (
                            <AppText variant="caption" tone={own ? 'onPrimary' : 'secondary'}>
                              Tap to view
                            </AppText>
                          ) : null}
                        </View>
                      ) : (
                        <AppText variant="body" tone={own ? 'onPrimary' : 'primary'}>{item.body}</AppText>
                      )}
                      {!item.deleted_at ? (
                        <MessageReactionChips
                          reactions={reactions.filter(
                            (row) => row.group_message_id === item.id
                          )}
                          userId={userId}
                          own={own}
                          disabled={reactionBusy}
                          onPress={() => setSheet({
                            type: 'message',
                            message: item,
                          })}
                        />
                      ) : null}
                    </DmMessageBubble>
                    </View>
                  </View>
                );
              }}
              ListEmptyComponent={
                <View style={styles.empty}>
                  <AppText variant="body" tone="secondary" style={styles.centerText}>
                    No messages yet. Say hello!
                  </AppText>
                </View>
              }
            />
            <DmMessageComposer
              value={draft}
              onChangeText={setDraft}
              onSend={() => void send()}
              sending={sending}
              canSend={canSend}
              inputAccessibilityLabel="Group message text"
              sendAccessibilityLabel="Send group message"
            />
          </>
        )}
      </KeyboardAvoidingView>
      <ActionSheet
        visible={sheet !== null}
        title={sheetTitle}
        message={sheetMessage}
        actions={sheetActions}
        onClose={closeSheet}
        dismissDisabled={sheetBusy || reactionBusy}
      >
        {sheet?.type === 'message' &&
        !sheet.message.deleted_at ? (
          <MessageReactionPicker
            selected={reactions.find(
              (row) =>
                row.group_message_id === sheet.message.id &&
                row.user_id === userId
            )?.emoji ?? null}
            disabled={sheetBusy || reactionBusy}
            onSelect={(reaction) => {
              if (sheet?.type === 'message') {
                void handleReactionSelect(sheet.message, reaction);
              }
            }}
          />
        ) : null}
      </ActionSheet>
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
  content: { flex: 1 },
  state: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 12, paddingHorizontal: 24 },
  centerText: { textAlign: 'center' },
  header: { marginHorizontal: -16, paddingHorizontal: 20, paddingVertical: 12, gap: 4 },
  detailsLink: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  detailsTitle: { flex: 1, gap: 2, minWidth: 0 },
  list: { flex: 1 },
  listContent: { paddingHorizontal: 16, paddingVertical: 20, flexGrow: 1, gap: 12 },
  messageRow: { flexDirection: 'row', justifyContent: 'flex-start' },
  ownMessageRow: { justifyContent: 'flex-end' },
  senderName: { fontWeight: '600' },
  sharedCollection: { gap: 7 },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 40 },
});
