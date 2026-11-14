import ActionSheet from '@/components/action-sheet';
import AppText from '@/components/app-text';
import PageHeader from '@/components/page-header';
import ScreenHeader, { SCREEN_HEADER_HEIGHT } from '@/components/screen-header';
import { RADIUS } from '@/constants/radius';
import { SPACING } from '@/constants/spacing';
import { useProfile } from '@/context/profile-context';
import { useAppColors } from '@/hooks/use-app-colors';
import { useHomeStickyHeader } from '@/hooks/use-home-sticky-header';
import Reanimated from 'react-native-reanimated';
import { useAuth } from '@/hooks/use-auth';
import {
  getExistingPushToken,
  registerForPushNotifications,
} from '@/lib/notifications';
import { deleteAccount } from '@/lib/supabase/account';
import { getReactionPushEnabled, setReactionPushEnabled } from '@/lib/supabase/reaction-notification-preferences';
import {
  deletePushToken,
  isPushTokenRegistered,
  upsertPushToken,
} from '@/lib/supabase/push-tokens';
import {
  getPushNotificationsEnabled,
  resetWelcomeStatus,
  setPushNotificationsEnabled,
} from '@/services/onboarding-service';
import { clearRecentSearches } from '@/services/recent-search-service';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';
import {
  ActivityIndicator,
  AppState,
  Platform,
  Pressable,
  StyleSheet,
  Switch,
  View
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

export default function SettingsScreen() {
  const colors = useAppColors();
  const insets = useSafeAreaInsets();
  const bottomScrollClearance = Math.max(40, insets.bottom + 24);
  const { signOut, user } = useAuth();
  const { profile } = useProfile();
  // Stable callbacks keep this UI-thread handler independent of Settings
  // state changes (notification toggle, dialogs, account actions).
  const ignoreSettingsScroll = useCallback((_offsetY: number) => {}, []);
  const ignoreSettingsScrolled = useCallback((_scrolled: boolean) => {}, []);
  const { scrollHandler: onSettingsScroll, headerStyle: settingsHeaderStyle } =
    useHomeStickyHeader(ignoreSettingsScroll, ignoreSettingsScrolled);

  const [isSigningOut, setIsSigningOut] =
    useState(false);

  const [
    isDeletingAccount,
    setIsDeletingAccount,
  ] = useState(false);

  const [
    isSignOutSheetVisible,
    setIsSignOutSheetVisible,
  ] = useState(false);

  const [
    isDeleteAccountSheetVisible,
    setIsDeleteAccountSheetVisible,
  ] = useState(false);

  const [
    errorSheet,
    setErrorSheet,
  ] = useState<{
    title: string;
    message: string;
  } | null>(null);

  const [
    isPushEnabled,
    setIsPushEnabled,
  ] = useState(false);

  const [
    isPushUpdating,
    setIsPushUpdating,
  ] = useState(false);

  // Separate refs from render state: block duplicate writes synchronously
  // and ignore status reads started before a user presses the switch.
  const pushOperationRef = useRef(false);
  const reactionPushOperationRef = useRef(false);
  const reactionPushReadRef = useRef(0);
  const [reactionPushEnabled, setReactionPushEnabledState] = useState(true);
  const [reactionPushUpdating, setReactionPushUpdating] = useState(false);

  const refreshReactionPushState = useCallback(async () => {
    const version = ++reactionPushReadRef.current;
    if (!user?.id || reactionPushOperationRef.current) return;
    try {
      const enabled = await getReactionPushEnabled(user.id);
      if (version === reactionPushReadRef.current &&
          !reactionPushOperationRef.current) setReactionPushEnabledState(enabled);
    } catch (error) {
      if (__DEV__) console.warn('Unable to load reaction push preference:', error);
    }
  }, [user?.id]);

  useEffect(() => { void refreshReactionPushState(); }, [refreshReactionPushState]);

  async function handleReactionPushToggle(enabled: boolean) {
    if (!user?.id || reactionPushOperationRef.current) return;
    const previous = reactionPushEnabled;
    reactionPushOperationRef.current = true;
    reactionPushReadRef.current += 1;
    setReactionPushEnabledState(enabled);
    setReactionPushUpdating(true);
    try {
      await setReactionPushEnabled(user.id, enabled);
    } catch {
      setReactionPushEnabledState(previous);
      setErrorSheet({ title: 'Unable to Update Notifications',
        message: 'Your reaction notification preference could not be saved.' });
    } finally {
      reactionPushOperationRef.current = false;
      setReactionPushUpdating(false);
    }
  }
  const pushRefreshVersionRef = useRef(0);

  const refreshPushState =
    useCallback(async () => {
      if (pushOperationRef.current) {
        // A permission prompt can briefly re-activate the app. Don't let
        // that refresh overwrite the user's in-progress switch animation.
        return;
      }

      const refreshVersion = ++pushRefreshVersionRef.current;

      try {
        let nextEnabled = false;

        if (user?.id) {
          const pushNotificationsEnabled =
            await getPushNotificationsEnabled(
              user.id
            );

          if (pushNotificationsEnabled) {
            const expoPushToken =
              await getExistingPushToken();

            if (expoPushToken) {
              nextEnabled =
                await isPushTokenRegistered(
                  expoPushToken
                );
            }
          }
        }

        if (
          !pushOperationRef.current &&
          refreshVersion === pushRefreshVersionRef.current
        ) {
          setIsPushEnabled(nextEnabled);
        }
      } catch (error) {
        if (__DEV__) {
          console.log(
            'Failed to load push notification status:',
            error
          );
        }
      }
    }, [user?.id]);

  useEffect(() => {
    void refreshPushState();

    const subscription =
      AppState.addEventListener(
        'change',
        (nextState) => {
          if (nextState === 'active') {
            void refreshPushState();
          }
        }
      );

    return () => {
      subscription.remove();
    };
  }, [refreshPushState]);

  async function handlePushToggle(
    enabled: boolean
  ) {
    if (
      pushOperationRef.current ||
      !user?.id
    ) {
      return;
    }

    const previousValue = isPushEnabled;
    pushOperationRef.current = true;
    pushRefreshVersionRef.current += 1;

    // Animate immediately; permission/token/database work continues without
    // replacing the Switch with a loading indicator.
    setIsPushEnabled(enabled);
    setIsPushUpdating(true);
    let refreshAfterFailure = false;

    try {
      if (!enabled) {
        const expoPushToken =
          await getExistingPushToken();

        if (expoPushToken) {
          await deletePushToken(
            expoPushToken
          );
        }

        await setPushNotificationsEnabled(
          user.id,
          false
        );

        setIsPushEnabled(false);
        return;
      }

      const {
        token: expoPushToken,
      } =
        await registerForPushNotifications();

      if (!expoPushToken) {
        await setPushNotificationsEnabled(
          user.id,
          false
        );

        setIsPushEnabled(false);

        setErrorSheet({
          title: 'Notifications Are Off',
          message:
            'Enable notifications for Top 3 in your phone’s Settings, then return here and turn notifications on.',
        });

        return;
      }

      if (
        Platform.OS !== 'ios' &&
        Platform.OS !== 'android'
      ) {
        setIsPushEnabled(previousValue);
        return;
      }

      await upsertPushToken({
        userId: user.id,
        expoPushToken,
        platform: Platform.OS,
      });

      await setPushNotificationsEnabled(
        user.id,
        true
      );

      setIsPushEnabled(true);
    } catch (error) {
      console.error(
        'Failed to update push notifications:',
        error
      );

      // Failed writes should never leave the switch falsely enabled/disabled.
      setIsPushEnabled(previousValue);
      refreshAfterFailure = true;
      setErrorSheet({
        title: 'Unable to Update Notifications',
        message:
          'Something went wrong while updating your notification settings. Please try again.',
      });
    } finally {
      pushOperationRef.current = false;
      setIsPushUpdating(false);
      if (refreshAfterFailure) {
        // Reconcile rare partial writes (e.g. token removed, preference not saved).
        void refreshPushState();
      }
    }
  }

  const canChangePassword =
    user?.identities?.some(
      (identity) =>
        identity.provider === 'email'
    ) ?? false;

  function openEditProfile() {
    router.push('/edit-profile');
  }

  function openPrivacy() {
    router.push('/privacy');
  }

  function openBlockedUsers() {
    router.push('/blocked-users');
  }

  function openChangePassword() {
    router.push('/change-password');
  }

  function openAbout() {
    router.push('/about');
  }

  function openSupport() {
    router.push('/support');
  }

  function openPrivacyPolicy() {
    router.push('/privacy-policy');
  }

  function openTermsOfUse() {
    router.push('/terms-of-use');
  }

  function openCommunityStandards() {
    router.push('/community-standards');
  }

  function openModeration() {
    router.push('/moderation');
  }

  function openNotificationComposer() {
    router.push('/notification-composer');
  }

  function openListIdeas() {
    router.push('/admin-list-ideas');
  }

  function confirmSignOut() {
    if (isSigningOut) {
      return;
    }

    setIsSignOutSheetVisible(true);
  }

  async function handleSignOut() {
    if (isSigningOut) {
      return;
    }

    setIsSigningOut(true);

    try {
      await signOut();
      router.replace('/sign-in');
    } catch (error) {
      console.error(
        'Failed to sign out:',
        error
      );

      setErrorSheet({
        title: 'Unable to Sign Out',
        message:
          'Something went wrong while signing you out. Please try again.',
      });
    } finally {
      setIsSigningOut(false);
    }
  }

  function confirmDeleteAccount() {
    if (
      isDeletingAccount ||
      isSigningOut
    ) {
      return;
    }

    setIsDeleteAccountSheetVisible(true);
  }

  async function handleDeleteAccount() {
    if (
      isDeletingAccount ||
      isSigningOut
    ) {
      return;
    }

    setIsDeletingAccount(true);

    const deletingUserId = user?.id ?? null;

    try {
      await deleteAccount();

      if (deletingUserId) {
        await clearRecentSearches(
          deletingUserId
        );
      }

      await resetWelcomeStatus();

      try {
        await signOut();
      } catch (signOutError) {
        console.warn(
          'Account was deleted, but local sign out failed:',
          signOutError
        );
      }

      router.replace('/onboarding');
    } catch (error) {
      console.error(
        'Failed to delete account:',
        error
      );

      setErrorSheet({
        title: 'Unable to Delete Account',
        message:
          'Something went wrong while deleting your account. Please try again.',
      });
    } finally {
      setIsDeletingAccount(false);
    }
  }

  return (
    <SafeAreaView
      style={[
        styles.container,
        {
          backgroundColor: colors.background,
        },
      ]}
      edges={['left', 'right']}>
      <Reanimated.View
        pointerEvents="box-none"
        style={[
          {
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            height: insets.top + SCREEN_HEADER_HEIGHT + 16,
            zIndex: 30,
          },
          settingsHeaderStyle,
        ]}>
        <ScreenHeader
          showBackButton
          overlay
          featheredBackdrop
          androidStatusBarGlass
        />
      </Reanimated.View>

      <ActionSheet
        visible={isSignOutSheetVisible}
        title="Sign out?"
        message="You will need to sign in again to access your Top 3 account."
        actions={[
          {
            label: 'Sign Out',
            variant: 'destructive',
            onPress: () => {
              setIsSignOutSheetVisible(false);
              void handleSignOut();
            },
          },
          {
            label: 'Cancel',
            variant: 'cancel',
            onPress: () => {
              setIsSignOutSheetVisible(false);
            },
          },
        ]}
        onClose={() => {
          setIsSignOutSheetVisible(false);
        }}
      />

      <ActionSheet
        visible={isDeleteAccountSheetVisible}
        title="Delete your account?"
        message="This permanently deletes your Top 3 account, profile, lists, comments, likes, follows, and other account data. This cannot be undone."
        actions={[
          {
            label: 'Delete Account',
            variant: 'destructive',
            onPress: () => {
              setIsDeleteAccountSheetVisible(false);
              void handleDeleteAccount();
            },
          },
          {
            label: 'Cancel',
            variant: 'cancel',
            onPress: () => {
              setIsDeleteAccountSheetVisible(false);
            },
          },
        ]}
        onClose={() => {
          setIsDeleteAccountSheetVisible(false);
        }}
      />

      <ActionSheet
        visible={errorSheet !== null}
        title={errorSheet?.title ?? ''}
        message={errorSheet?.message ?? ''}
        actions={[
          {
            label: 'OK',
            onPress: () => {
              setErrorSheet(null);
            },
          },
        ]}
        onClose={() => {
          setErrorSheet(null);
        }}
      />

      <Reanimated.ScrollView
        style={styles.scrollView}
        contentContainerStyle={[
          styles.content,
          // Retain the original Settings heading position after removing
          // the SafeAreaView top inset; content can now scroll behind glass.
          { paddingTop: SCREEN_HEADER_HEIGHT + insets.top },
          { paddingBottom: bottomScrollClearance },
        ]}
        onScroll={onSettingsScroll}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}>
        <View style={styles.pageHeaderContainer}>
          <PageHeader
            title="Settings"
            subtitle="Manage your account and app preferences."
          />
        </View>

        <View style={styles.section}>
          <AppText
            variant="sectionTitle"
            style={styles.sectionTitle}>
            Account
          </AppText>

          <View
            style={[
              styles.card,
              {
                backgroundColor: colors.surface,
              },
            ]}>
            <Pressable
              style={({ pressed }) => [
                styles.row,
                pressed && styles.pressed,
              ]}
              onPress={openEditProfile}
              accessibilityRole="button"
              accessibilityLabel="Open Edit Profile">
              <View
                  style={[
                    styles.iconContainer,
                    {
                      backgroundColor:
                        colors.background,
                    },
                  ]}>
                <Ionicons
                  name="person-outline"
                  size={23}
                  color={colors.text}
                />
              </View>

              <View style={styles.rowDetails}>
                <AppText variant="headline">
                  Edit Profile
                </AppText>

                <AppText
                  variant="label"
                  tone="tertiary"
                  emphasis="regular"
                  style={styles.rowSubtitle}>
                  Update your photo, name, username, and bio
                </AppText>
              </View>

              <Ionicons
                name="chevron-forward"
                size={21}
                color={colors.tertiaryText}
              />
            </Pressable>

            <View
              style={[
                styles.divider,
                {
                  backgroundColor: colors.border,
                },
              ]}
            />

            <Pressable
              style={({ pressed }) => [
                styles.row,
                pressed && styles.pressed,
              ]}
              onPress={openPrivacy}
              accessibilityRole="button"
              accessibilityLabel="Open Privacy settings">
              <View
                  style={[
                    styles.iconContainer,
                    {
                      backgroundColor:
                        colors.background,
                    },
                  ]}>
                <Ionicons
                  name="shield-checkmark-outline"
                  size={23}
                  color={colors.text}
                />
              </View>

              <View style={styles.rowDetails}>
                <AppText variant="headline">
                  Privacy
                </AppText>

                <AppText
                  variant="label"
                  tone="tertiary"
                  emphasis="regular"
                  style={styles.rowSubtitle}>
                  Control who can view your lists
                </AppText>
              </View>

              <Ionicons
                name="chevron-forward"
                size={21}
                color={colors.tertiaryText}
              />
            </Pressable>

            <View
              style={[
                styles.divider,
                {
                  backgroundColor: colors.border,
                },
              ]}
            />

            <Pressable
              style={({ pressed }) => [
                styles.row,
                pressed && styles.pressed,
              ]}
              onPress={openBlockedUsers}
              accessibilityRole="button"
              accessibilityLabel="Open Blocked Users">
              <View
                  style={[
                    styles.iconContainer,
                    {
                      backgroundColor:
                        colors.background,
                    },
                  ]}>
                <Ionicons
                  name="ban-outline"
                  size={23}
                  color={colors.text}
                />
              </View>

              <View style={styles.rowDetails}>
                <AppText variant="headline">
                  Blocked Users
                </AppText>

                <AppText
                  variant="label"
                  tone="tertiary"
                  emphasis="regular"
                  style={styles.rowSubtitle}>
                  Manage people you&apos;ve blocked
                </AppText>
              </View>

              <Ionicons
                name="chevron-forward"
                size={21}
                color={colors.tertiaryText}
              />
            </Pressable>

            {canChangePassword ? (
              <>
                <View
              style={[
                styles.divider,
                {
                  backgroundColor: colors.border,
                },
              ]}
            />

                <Pressable
                  style={({ pressed }) => [
                    styles.row,
                    pressed && styles.pressed,
                  ]}
                  onPress={openChangePassword}
                  accessibilityRole="button"
                  accessibilityLabel="Open Change Password">
                  <View
                  style={[
                    styles.iconContainer,
                    {
                      backgroundColor:
                        colors.background,
                    },
                  ]}>
                    <Ionicons
                      name="key-outline"
                      size={23}
                      color={colors.text}
                    />
                  </View>

                  <View style={styles.rowDetails}>
                    <AppText variant="headline">
                  Change Password
                </AppText>

                    <AppText
                  variant="label"
                  tone="tertiary"
                  emphasis="regular"
                  style={styles.rowSubtitle}>
                  Update your account password
                </AppText>
                  </View>

                  <Ionicons
                    name="chevron-forward"
                    size={21}
                    color={colors.tertiaryText}
                  />
                </Pressable>
              </>
            ) : null}
          </View>
        </View>

        <View style={styles.section}>
          <AppText
            variant="sectionTitle"
            style={styles.sectionTitle}>
            App
          </AppText>

          <View
            style={[
              styles.card,
              {
                backgroundColor: colors.surface,
              },
            ]}>
            <View style={styles.row}>
              <View
                  style={[
                    styles.iconContainer,
                    {
                      backgroundColor:
                        colors.background,
                    },
                  ]}>
                <Ionicons
                  name="notifications-outline"
                  size={23}
                  color={colors.text}
                />
              </View>

              <View style={styles.rowDetails}>
                <AppText variant="headline">
                  Notifications
                </AppText>

                <AppText
                  variant="label"
                  tone="tertiary"
                  emphasis="regular"
                  style={styles.rowSubtitle}>
                  Likes, comments, messages, and more
                </AppText>
              </View>

              <View
                style={styles.notificationControl}
                // Block a second tap without dimming, replacing or remounting
                // the native switch during its animation.
                pointerEvents={isPushUpdating ? 'none' : 'auto'}>
                <Switch
                  value={isPushEnabled}
                  onValueChange={(enabled) => {
                    void handlePushToggle(enabled);
                  }}
                  trackColor={{
                    false: colors.disabledBackground,
                    true: colors.accent,
                  }}
                  thumbColor="#FFFFFF"
                  ios_backgroundColor={
                    colors.disabledBackground
                  }
                  accessibilityLabel="Push notifications"
                  accessibilityHint="Turns Top 3 push notifications on or off"
                />
              </View>
            </View>

            <View
              style={[styles.divider, { backgroundColor: colors.border }]}
            />

            <View style={styles.row}>
              <View style={[styles.rowDetails, { marginLeft: 42 + SPACING.md }]}>
                <AppText variant="body">Message reaction pushes</AppText>
                <AppText variant="label" tone="tertiary" emphasis="regular" style={styles.rowSubtitle}>
                  Get a push when someone reacts to your message
                </AppText>
              </View>
              <View style={styles.notificationControl}
                pointerEvents={reactionPushUpdating ? 'none' : 'auto'}>
                <Switch value={reactionPushEnabled}
                  onValueChange={(enabled) => { void handleReactionPushToggle(enabled); }}
                  trackColor={{ false: colors.disabledBackground, true: colors.accent }}
                  thumbColor="#FFFFFF"
                  ios_backgroundColor={colors.disabledBackground}
                  accessibilityLabel="Message reaction push notifications"
                  accessibilityHint="Turn reaction push notifications on or off; in-app notifications remain enabled"
                />
              </View>
            </View>

            <View
              style={[
                styles.divider,
                {
                  backgroundColor: colors.border,
                },
              ]}
            />

            <Pressable
              style={({ pressed }) => [
                styles.row,
                pressed && styles.pressed,
              ]}
              onPress={openAbout}
              accessibilityRole="button"
              accessibilityLabel="Open About Top 3">
              <View
                  style={[
                    styles.iconContainer,
                    {
                      backgroundColor:
                        colors.background,
                    },
                  ]}>
                <Ionicons
                  name="information-circle-outline"
                  size={23}
                  color={colors.text}
                />
              </View>

              <View style={styles.rowDetails}>
                <AppText variant="headline">
                  About
                </AppText>

                <AppText
                  variant="label"
                  tone="tertiary"
                  emphasis="regular"
                  style={styles.rowSubtitle}>
                  Version, build, and app information
                </AppText>
              </View>

              <Ionicons
                name="chevron-forward"
                size={21}
                color={colors.tertiaryText}
              />
            </Pressable>

            <View
              style={[
                styles.divider,
                {
                  backgroundColor: colors.border,
                },
              ]}
            />

            <Pressable
              style={({ pressed }) => [
                styles.row,
                pressed && styles.pressed,
              ]}
              onPress={openSupport}
              accessibilityRole="button"
              accessibilityLabel="Open Support">
              <View
                  style={[
                    styles.iconContainer,
                    {
                      backgroundColor:
                        colors.background,
                    },
                  ]}>
                <Ionicons
                  name="help-circle-outline"
                  size={23}
                  color={colors.text}
                />
              </View>

              <View style={styles.rowDetails}>
                <AppText variant="headline">
                  Support
                </AppText>

                <AppText
                  variant="label"
                  tone="tertiary"
                  emphasis="regular"
                  style={styles.rowSubtitle}>
                  Get help or contact Top 3 support
                </AppText>
              </View>

              <Ionicons
                name="chevron-forward"
                size={21}
                color={colors.tertiaryText}
              />
            </Pressable>

            {profile.isAdmin ? (
              <>
                <View
              style={[
                styles.divider,
                {
                  backgroundColor: colors.border,
                },
              ]}
            />

                <Pressable
                  style={({ pressed }) => [
                    styles.row,
                    pressed && styles.pressed,
                  ]}
                  onPress={openModeration}
                  accessibilityRole="button"
                  accessibilityLabel="Open Moderation">
                  <View
                  style={[
                    styles.iconContainer,
                    {
                      backgroundColor:
                        colors.background,
                    },
                  ]}>
                    <Ionicons
                      name="shield-outline"
                      size={23}
                      color={colors.text}
                    />
                  </View>

                  <View style={styles.rowDetails}>
                    <AppText variant="headline">
                  Moderation
                </AppText>

                    <AppText
                  variant="label"
                  tone="tertiary"
                  emphasis="regular"
                  style={styles.rowSubtitle}>
                  Review pending reports
                </AppText>
                  </View>

                  <Ionicons
                    name="chevron-forward"
                    size={21}
                    color={colors.tertiaryText}
                  />
                </Pressable>

                <View
                  style={[
                    styles.divider,
                    { backgroundColor: colors.border },
                  ]}
                />

                <Pressable
                  style={({ pressed }) => [styles.row, pressed && styles.pressed]}
                  onPress={openListIdeas}
                  accessibilityRole="button"
                  accessibilityLabel="Open Manage List Ideas">
                  <View style={[styles.iconContainer, { backgroundColor: colors.background }]}>
                    <Ionicons name="list-outline" size={23} color={colors.text} />
                  </View>
                  <View style={styles.rowDetails}>
                    <AppText variant="headline">Manage List Ideas</AppText>
                    <AppText variant="label" tone="tertiary" emphasis="regular" style={styles.rowSubtitle}>
                      Create, preview and publish Movie Themes
                    </AppText>
                  </View>
                  <Ionicons name="chevron-forward" size={21} color={colors.tertiaryText} />
                </Pressable>

                <View style={[styles.divider, { backgroundColor: colors.border }]} />
                <Pressable
                  style={({ pressed }) => [
                    styles.row,
                    pressed && styles.pressed,
                  ]}
                  onPress={openNotificationComposer}
                  accessibilityRole="button"
                  accessibilityLabel="Open Send Notification">
                  <View
                  style={[
                    styles.iconContainer,
                    {
                      backgroundColor:
                        colors.background,
                    },
                  ]}>
                    <Ionicons
                      name="paper-plane-outline"
                      size={23}
                      color={colors.text}
                    />
                  </View>

                  <View style={styles.rowDetails}>
                    <AppText variant="headline">
                  Send Notification
                </AppText>

                    <AppText
                  variant="label"
                  tone="tertiary"
                  emphasis="regular"
                  style={styles.rowSubtitle}>
                  Create and send push notifications
                </AppText>
                  </View>

                  <Ionicons
                    name="chevron-forward"
                    size={21}
                    color={colors.tertiaryText}
                  />
                </Pressable>
              </>
            ) : null}
          </View>
        </View>

        <View style={styles.section}>
          <AppText
            variant="sectionTitle"
            style={styles.sectionTitle}>
            Legal
          </AppText>

          <View
            style={[
              styles.card,
              {
                backgroundColor: colors.surface,
              },
            ]}>
            <View
              style={[
                styles.divider,
                {
                  backgroundColor: colors.border,
                },
              ]}
            />

            <Pressable
              style={({ pressed }) => [
                styles.row,
                pressed && styles.pressed,
              ]}
              onPress={openPrivacyPolicy}
              accessibilityRole="button"
              accessibilityLabel="Open Privacy Policy">
              <View
                  style={[
                    styles.iconContainer,
                    {
                      backgroundColor:
                        colors.background,
                    },
                  ]}>
                <Ionicons
                  name="document-text-outline"
                  size={23}
                  color={colors.text}
                />
              </View>

              <View style={styles.rowDetails}>
                <AppText variant="headline">
                  Privacy Policy
                </AppText>

                <AppText
                  variant="label"
                  tone="tertiary"
                  emphasis="regular"
                  style={styles.rowSubtitle}>
                  Learn how Top 3 handles your information
                </AppText>
              </View>

              <Ionicons
                name="chevron-forward"
                size={21}
                color={colors.tertiaryText}
              />
            </Pressable>

            <View
              style={[
                styles.divider,
                {
                  backgroundColor: colors.border,
                },
              ]}
            />

            <Pressable
              style={({ pressed }) => [
                styles.row,
                pressed && styles.pressed,
              ]}
              onPress={openTermsOfUse}
              accessibilityRole="button"
              accessibilityLabel="Open Terms of Use">
              <View
                  style={[
                    styles.iconContainer,
                    {
                      backgroundColor:
                        colors.background,
                    },
                  ]}>
                <Ionicons
                  name="reader-outline"
                  size={23}
                  color={colors.text}
                />
              </View>

              <View style={styles.rowDetails}>
                <AppText variant="headline">
                  Terms of Use
                </AppText>

                <AppText
                  variant="label"
                  tone="tertiary"
                  emphasis="regular"
                  style={styles.rowSubtitle}>
                  Review the terms for using Top 3
                </AppText>
              </View>

              <Ionicons
                name="chevron-forward"
                size={21}
                color={colors.tertiaryText}
              />
            </Pressable>

            <View
              style={[
                styles.divider,
                {
                  backgroundColor: colors.border,
                },
              ]}
            />

            <Pressable
              style={({ pressed }) => [
                styles.row,
                pressed && styles.pressed,
              ]}
              onPress={openCommunityStandards}
              accessibilityRole="button"
              accessibilityLabel="Open Community Standards">
              <View
                  style={[
                    styles.iconContainer,
                    {
                      backgroundColor:
                        colors.background,
                    },
                  ]}>
                <Ionicons
                  name="people-outline"
                  size={23}
                  color={colors.text}
                />
              </View>

              <View style={styles.rowDetails}>
                <AppText variant="headline">
                  Community Standards
                </AppText>

                <AppText
                  variant="label"
                  tone="tertiary"
                  emphasis="regular"
                  style={styles.rowSubtitle}>
                  See the rules for content and behaviour
                </AppText>
              </View>

              <Ionicons
                name="chevron-forward"
                size={21}
                color={colors.tertiaryText}
              />
            </Pressable>

          </View>
        </View>

        <View style={styles.signOutSection}>
          <Pressable
            style={({ pressed }) => [
              styles.signOutButton,
              {
                backgroundColor: colors.surface,
                borderColor: 'transparent',
              },
              pressed &&
                !isSigningOut &&
                !isDeletingAccount &&
                styles.pressed,
              (isSigningOut ||
                isDeletingAccount) &&
                styles.disabled,
            ]}
            onPress={confirmSignOut}
            disabled={
              isSigningOut ||
              isDeletingAccount
            }
            accessibilityRole="button"
            accessibilityLabel="Sign out of Top 3"
            accessibilityState={{
              disabled:
                isSigningOut ||
                isDeletingAccount,
            }}>
            {isSigningOut ? (
              <ActivityIndicator
                size="small"
                color={colors.text}
              />
            ) : null}

            <AppText
              variant="headline"
              style={styles.signOutButtonText}>
              {isSigningOut
                ? 'Signing Out…'
                : 'Sign Out'}
            </AppText>
          </Pressable>

          <Pressable
            style={({ pressed }) => [
              styles.deleteAccountButton,
              {
                backgroundColor: colors.surface,
                borderColor: colors.destructive,
              },
              pressed &&
                !isDeletingAccount &&
                !isSigningOut &&
                styles.pressed,
              (isDeletingAccount ||
                isSigningOut) &&
                styles.disabled,
            ]}
            onPress={confirmDeleteAccount}
            disabled={
              isDeletingAccount ||
              isSigningOut
            }
            accessibilityRole="button"
            accessibilityLabel="Delete Top 3 account"
            accessibilityState={{
              disabled:
                isDeletingAccount ||
                isSigningOut,
            }}>
            {isDeletingAccount ? (
              <ActivityIndicator
                size="small"
                color={colors.destructive}
              />
            ) : null}

            <AppText
              variant="headline"
              tone="destructive"
              style={styles.deleteAccountButtonText}>
              {isDeletingAccount
                ? 'Deleting Account…'
                : 'Delete Account'}
            </AppText>
          </Pressable>
        </View>
      </Reanimated.ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },

  scrollView: {
    flex: 1,
  },

  content: {
    flexGrow: 1,
    paddingHorizontal: SPACING.xl,
    paddingTop: SCREEN_HEADER_HEIGHT,
    paddingBottom: 40,
  },

  pageHeaderContainer: {
    marginHorizontal: -SPACING.xl,
  },

  section: {
    marginTop: SPACING.sm,
  },

  sectionTitle: {
    marginBottom: SPACING.md,
  },

  signOutSection: {
    marginTop: SPACING.xl,
    paddingTop: 8,
  },

  card: {
    borderRadius: RADIUS.xl,
    overflow: 'hidden',
  },

  row: {
    minHeight: 76,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
  },

  divider: {
    height: StyleSheet.hairlineWidth,
    marginLeft: SPACING.lg,
  },

  iconContainer: {
    width: 42,
    height: 42,
    borderRadius: RADIUS.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },

  rowDetails: {
    flex: 1,
    minWidth: 0,
    marginLeft: SPACING.md,
    marginRight: SPACING.sm,
  },

  notificationControl: {
    alignSelf: 'center',
    justifyContent: 'center',
  },



  rowSubtitle: {
    marginTop: 3,
  },

  signOutButton: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.sm,
    paddingHorizontal: SPACING.xl,
    borderRadius: RADIUS.xl,
    borderWidth: 1,
  },

  signOutButtonText: {
    textAlign: 'center',
  },

  deleteAccountButton: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.sm,
    marginTop: SPACING.md,
    paddingHorizontal: SPACING.xl,
    borderRadius: RADIUS.xl,
    borderWidth: 1,
  },

  deleteAccountButtonText: {
    textAlign: 'center',
  },

  pressed: {
    opacity: 0.68,
  },

  disabled: {
    opacity: 0.55,
  },
});