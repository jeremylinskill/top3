import { getDiscoveryFranchiseParams } from '@/services/movie-franchise-discovery';
import { refreshMusicianEditorialInPosts } from '@/services/post-service';
import ActionSheet, {
  ActionSheetAction,
} from '@/components/action-sheet';
import AppText from '@/components/app-text';
import CommentsSheet from '@/components/comments-sheet';
import PrimaryButton from '@/components/primary-button';
import ScreenHeader, { SCREEN_HEADER_HEIGHT } from '@/components/screen-header';
import Top3Card from '@/components/top3-card';
import UserAvatar from '@/components/user-avatar';
import { useProfile } from '@/context/profile-context';
import { useAppColors } from '@/hooks/use-app-colors';
import { usePublishedCollectionShare } from '@/hooks/use-published-collection-share';
import { useHomeStickyHeader } from '@/hooks/use-home-sticky-header';
import Reanimated from 'react-native-reanimated';
import { trackAnalyticsEvent } from '@/lib/analytics';
import { getProfileById } from '@/lib/supabase/profiles';
import {
  createPostReport,
  ReportReason,
} from '@/lib/supabase/reports';
import { getPublishedPosts } from '@/services/post-service';
import { Post } from '@/types/post';
import { UserProfile } from '@/types/user-profile';
import { Ionicons } from '@expo/vector-icons';
import {
  router,
  useLocalSearchParams,
} from 'expo-router';
import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { SafeAreaView, type Edge, useSafeAreaInsets } from 'react-native-safe-area-context';

// Populated screen scrolls under the status bar; loading/error states
// use their existing full safe-area layout unchanged.
const PUBLISHED_TOP3_SAFE_AREA_EDGES: Edge[] =
  Platform.OS === 'android'
    ? ['left', 'right', 'bottom']
    : ['left', 'right'];

function normalizeTopic(topic?: string) {
  return topic?.trim().toLowerCase() || 'general';
}

type ReportTop3Sheet =
  | { type: 'actions' }
  | { type: 'reasons' }
  | {
      type: 'confirm';
      reason: ReportReason;
      reasonLabel: string;
    }
  | { type: 'report-success' }
  | { type: 'report-error' }
  | null;

export default function PublishedTop3Screen() {
  const colors = useAppColors();
  const { sharePublishedCollection, shareSheet } = usePublishedCollectionShare();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{
    postId?: string | string[];
    openComments?: string | string[];
  }>();

  const postId = Array.isArray(params.postId)
    ? params.postId[0]
    : params.postId;

  const openComments = Array.isArray(
    params.openComments
  )
    ? params.openComments[0]
    : params.openComments;

  const shouldOpenComments =
    openComments === 'true';

  const { profile } = useProfile();

  const trackedCollectionViewPostIdRef =
    useRef<string | null>(null);

  // No JS header state updates while scrolling; sharing and reporting
  // remain driven by their original callbacks.
  const ignorePublishedFeedScroll = useCallback((_y: number) => {}, []);
  const ignorePublishedScrolled = useCallback((_scrolled: boolean) => {}, []);
  const { scrollHandler: onPublishedScroll, headerStyle: publishedHeaderStyle } =
    useHomeStickyHeader(ignorePublishedFeedScroll, ignorePublishedScrolled);


  const [post, setPost] = useState<Post | null>(
    null
  );

  const [author, setAuthor] =
    useState<UserProfile | null>(null);

  const [isLoadingPost, setIsLoadingPost] =
    useState(true);

  const [hasLoadError, setHasLoadError] =
    useState(false);

  const [loadAttempt, setLoadAttempt] =
    useState(0);

  const [isCommentsVisible, setIsCommentsVisible] =
    useState(false);

  const [
    reportSheet,
    setReportSheet,
  ] = useState<ReportTop3Sheet>(null);

  useEffect(() => {
    trackedCollectionViewPostIdRef.current =
      null;
  }, [postId]);

  useEffect(() => {
    if (
      post &&
      shouldOpenComments
    ) {
      setIsCommentsVisible(true);
    }
  }, [
    post,
    shouldOpenComments,
  ]);

  useEffect(() => {
    let isMounted = true;

    async function loadPost() {
      if (!postId) {
        if (isMounted) {
          setPost(null);
          setIsLoadingPost(false);
        }

        return;
      }

      setIsLoadingPost(true);
      setHasLoadError(false);

      try {
        const publishedPosts =
          await getPublishedPosts();

        const matchingPost =
          publishedPosts.find(
            (item) => item.id === postId
          ) ?? null;

        let matchingAuthor: UserProfile | null = null;

        if (matchingPost) {
          matchingAuthor =
            matchingPost.authorId === profile.id
              ? profile
              : await getProfileById(
                  matchingPost.authorId
                );
        }

        if (isMounted) {
          setPost(matchingPost);
          setAuthor(matchingAuthor);

          if (matchingPost) {
            void refreshMusicianEditorialInPosts([
              matchingPost,
            ])
              .then((refreshedPosts) => {
                if (
                  isMounted &&
                  refreshedPosts[0]
                ) {
                  setPost(refreshedPosts[0]);
                }
              })
              .catch((error) => {
                if (__DEV__) {
                  console.log(
                    'Failed to refresh published Top 3 musician editorial:',
                    error
                  );
                }
              });
          }

          if (
            matchingPost &&
            trackedCollectionViewPostIdRef.current !==
              matchingPost.id
          ) {
            trackedCollectionViewPostIdRef.current =
              matchingPost.id;

            trackAnalyticsEvent(
              'collection_viewed'
            );
          }
        }
      } catch (error) {
        if (__DEV__) {
          console.log(
            'Failed to load published Top 3:',
            error
          );
        }

        if (isMounted) {
          setPost(null);
          setAuthor(null);
          setHasLoadError(true);
        }
      } finally {
        if (isMounted) {
          setIsLoadingPost(false);
        }
      }
    }

    loadPost();

    return () => {
      isMounted = false;
    };
  }, [postId, profile, loadAttempt]);


  if (isLoadingPost) {
    return (
      <SafeAreaView
        style={[
          styles.container,
          {
            backgroundColor: colors.background,
          },
        ]}>
        <ScreenHeader showBackButton />

        <View style={styles.loadingContainer}>
          <ActivityIndicator
            size="small"
            color={colors.text}
          />

          <AppText
            variant="bodyLarge"
            tone="tertiary"
            style={styles.loadingText}>
            Loading Top 3…
          </AppText>
        </View>
      </SafeAreaView>
    );
  }

  if (hasLoadError) {
    return (
      <SafeAreaView
        style={[
          styles.container,
          {
            backgroundColor: colors.background,
          },
        ]}>
        <ScreenHeader showBackButton />

        <View style={styles.messageContainer}>
          <AppText
            variant="stateTitle"
            style={styles.messageTitle}>
            Couldn’t load this Top 3
          </AppText>

          <AppText
            variant="bodyLarge"
            tone="tertiary"
            style={styles.messageText}>
            Check your connection and try again.
          </AppText>

          <PrimaryButton
            title="Try Again"
            onPress={() =>
              setLoadAttempt((current) => current + 1)
            }
            style={styles.retryButton}
          />
        </View>
      </SafeAreaView>
    );
  }

  if (!post) {
    return (
      <SafeAreaView
        style={[
          styles.container,
          {
            backgroundColor: colors.background,
          },
        ]}>
        <ScreenHeader
          title="Top 3 Not Found"
          showBackButton
        />

        <View style={styles.messageContainer}>
          <AppText
            variant="stateTitle"
            style={styles.messageTitle}>
            This Top 3 is unavailable
          </AppText>

          <AppText
            variant="bodyLarge"
            tone="tertiary"
            style={styles.messageText}>
            It may have been removed or is no
            longer available.
          </AppText>
        </View>
      </SafeAreaView>
    );
  }

  const currentPost = post;

  const authorId = post.authorId;

  const isCurrentUserPost =
    authorId === profile.id;

  function openAuthorProfile() {
    if (isCurrentUserPost) {
      router.push('/profile');
      return;
    }

    router.push({
      pathname: '/public-profile',
      params: {
        userId: authorId,
      },
    });
  }

  function openCollectionFeed() {
    router.push({
      pathname: '/category-feed',
      params: {
        collectionScope: 'specific',
        category: currentPost.collection.category,
        topic: getDiscoveryFranchiseParams(currentPost.collection).collectionOptionId
          ? currentPost.collection.topic ?? 'general'
          : normalizeTopic(
          currentPost.collection.topic
        ),
        ...(currentPost.collection.type
          ? { type: currentPost.collection.type }
          : {}),
        ...getDiscoveryFranchiseParams(currentPost.collection),
      },
    });
  }

  async function shareCollection() {
    await sharePublishedCollection({
      postId: currentPost.id,
      title: currentPost.collection.title,
      source: 'published_detail',
    });
  }

  function editCollection() {
    if (!isCurrentUserPost) {
      return;
    }

    router.push({
      pathname: '/collection',
      params: {
        listId: currentPost.collection.id,
      },
    });
  }

  function closeReportSheet() {
    setReportSheet(null);
  }

  function openPostActions() {
    if (isCurrentUserPost) {
      return;
    }

    setReportSheet({
      type: 'actions',
    });
  }

  function openReportReasons() {
    if (isCurrentUserPost) {
      return;
    }

    setReportSheet({
      type: 'reasons',
    });
  }

  function confirmPostReport(
    reason: ReportReason,
    reasonLabel: string
  ) {
    if (isCurrentUserPost) {
      return;
    }

    setReportSheet({
      type: 'confirm',
      reason,
      reasonLabel,
    });
  }

  async function handleReportPost(
    reason: ReportReason
  ) {
    if (isCurrentUserPost) {
      return;
    }

    try {
      await createPostReport({
        reporterId: profile.id,
        reportedUserId: authorId,
        reportedPostId: currentPost.id,
        reason,
      });

      setReportSheet({
        type: 'report-success',
      });
    } catch (error) {
      console.error(
        'Failed to report Top 3:',
        error
      );

      setReportSheet({
        type: 'report-error',
      });
    }
  }

  let reportSheetTitle:
    | string
    | undefined;
  let reportSheetMessage:
    | string
    | undefined;
  let reportSheetActions:
    ActionSheetAction[] = [];

  if (reportSheet) {
    switch (reportSheet.type) {
      case 'actions':
        reportSheetTitle =
          undefined;

        reportSheetActions = [
          {
            label: 'Report List',
            onPress: openReportReasons,
          },
          {
            label: 'Cancel',
            variant: 'cancel',
            onPress: closeReportSheet,
          },
        ];
        break;

      case 'reasons':
        if (isCurrentUserPost) {
          closeReportSheet();
          break;
        }
        reportSheetTitle =
          'Report List';
        reportSheetMessage =
          'Why are you reporting this list?';

        reportSheetActions = [
          {
            label: 'Spam',
            onPress: () =>
              confirmPostReport(
                'spam',
                'Spam'
              ),
          },
          {
            label: 'Harassment or bullying',
            onPress: () =>
              confirmPostReport(
                'harassment',
                'Harassment or bullying'
              ),
          },
          {
            label: 'Hate or abusive content',
            onPress: () =>
              confirmPostReport(
                'hate_or_abuse',
                'Hate or abusive content'
              ),
          },
          {
            label: 'Inappropriate content',
            onPress: () =>
              confirmPostReport(
                'inappropriate_content',
                'Inappropriate content'
              ),
          },
          {
            label: 'Impersonation',
            onPress: () =>
              confirmPostReport(
                'impersonation',
                'Impersonation'
              ),
          },
          {
            label: 'Other',
            onPress: () =>
              confirmPostReport(
                'other',
                'Other'
              ),
          },
          {
            label: 'Cancel',
            variant: 'cancel',
            onPress: closeReportSheet,
          },
        ];
        break;

      case 'confirm':
        if (isCurrentUserPost) {
          closeReportSheet();
          break;
        }
        reportSheetTitle =
          'Report this list?';
        reportSheetMessage =
          `Reason: ${reportSheet.reasonLabel}`;

        reportSheetActions = [
          {
            label: 'Submit Report',
            variant: 'destructive',
            onPress: () => {
              const reason =
                reportSheet.reason;

              closeReportSheet();
              void handleReportPost(reason);
            },
          },
          {
            label: 'Cancel',
            variant: 'cancel',
            onPress: closeReportSheet,
          },
        ];
        break;

      case 'report-success':
        reportSheetTitle =
          'Report submitted';
        reportSheetMessage =
          'Thanks for letting us know. Your report has been submitted for review.';

        reportSheetActions = [
          {
            label: 'OK',
            variant: 'cancel',
            onPress: closeReportSheet,
          },
        ];
        break;

      case 'report-error':
        reportSheetTitle =
          'Unable to submit report';
        reportSheetMessage =
          'Please try again.';

        reportSheetActions = [
          {
            label: 'OK',
            variant: 'cancel',
            onPress: closeReportSheet,
          },
        ];
        break;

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
      edges={PUBLISHED_TOP3_SAFE_AREA_EDGES}>
      <View style={styles.keyboardView}>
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
            publishedHeaderStyle,
          ]}>
          <ScreenHeader
            showBackButton
            overlay
            featheredBackdrop
            androidStatusBarGlass
            rightIconName={
            isCurrentUserPost
              ? 'share-outline'
              : 'ellipsis-horizontal'
          }
          onRightPress={
            isCurrentUserPost
              ? () => {
                  void shareCollection();
                }
              : openPostActions
          }
          rightAccessibilityLabel={
            isCurrentUserPost
              ? 'Share Top 3'
              : 'Open Top 3 actions'
          }
          secondaryRightIconName={
            isCurrentUserPost
              ? undefined
              : 'share-outline'
          }
          onSecondaryRightPress={
            isCurrentUserPost
              ? undefined
              : () => {
                  void shareCollection();
                }
          }
          secondaryRightAccessibilityLabel="Share Top 3"
          />
        </Reanimated.View>

        <Reanimated.ScrollView
          style={styles.scrollView}
          contentContainerStyle={[
            styles.content,
            // Keep original Page/Card start after removing top safe area.
            { paddingTop: SCREEN_HEADER_HEIGHT + 20 + insets.top },
          ]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          onScroll={onPublishedScroll}
          scrollEventThrottle={16}>
          {author ? (
            <Pressable
              style={({ pressed }) => [
                styles.authorRow,
                {
                  backgroundColor: colors.surface,
                },
                pressed && styles.pressed,
              ]}
              onPress={openAuthorProfile}
              accessibilityRole="button"
              accessibilityLabel={`Open ${author.displayName}'s profile`}>
              <UserAvatar
                displayName={author.displayName}
                avatarUrl={author.avatarUrl}
                size={48}
                fontSize={20}
              />

              <View
                style={styles.authorDetails}>
                <AppText variant="headline">
                  {author.displayName}
                </AppText>

                <AppText
                  variant="subtitle"
                  tone="tertiary"
                  style={styles.username}>
                  @{author.username}
                </AppText>
              </View>

              <Ionicons
                name="chevron-forward"
                size={22}
                color={colors.tertiaryText}
              />
            </Pressable>
          ) : null}

          <Top3Card
            post={post}
            author={author}
            showAuthor={false}
            onTitlePress={
              openCollectionFeed
            }
            onEditPress={
              isCurrentUserPost
                ? editCollection
                : undefined
            }
            onCommentsPress={() =>
              setIsCommentsVisible(true)
            }
          />

        </Reanimated.ScrollView>

      </View>

      <CommentsSheet
        visible={isCommentsVisible}
        post={currentPost}
        onClose={() =>
          setIsCommentsVisible(false)
        }
      />

      {shareSheet}

      <ActionSheet
        visible={reportSheet !== null}
        title={reportSheetTitle}
        message={reportSheetMessage}
        actions={reportSheetActions}
        onClose={closeReportSheet}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },

  keyboardView: {
    flex: 1,
  },

  scrollView: {
    flex: 1,
  },

  content: {
    paddingHorizontal: 20,
    paddingTop: SCREEN_HEADER_HEIGHT + 20,
    paddingBottom: 28,
  },

  authorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
  },

  authorDetails: {
    flex: 1,
    marginLeft: 12,
  },

  username: {
    marginTop: 2,
  },

  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    paddingTop: 80,
  },

  loadingText: {
    marginTop: 10,
  },

  messageContainer: {
    flex: 1,
    alignItems: 'center',
    paddingTop: 80,
    paddingHorizontal: 24,
  },

  messageTitle: {
    textAlign: 'center',
  },

  messageText: {
    marginTop: 8,
    textAlign: 'center',
  },

  retryButton: {
    alignSelf: 'stretch',
    marginTop: 20,
  },

  pressed: {
    opacity: 0.65,
  },
});