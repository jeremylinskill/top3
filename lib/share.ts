import { trackAnalyticsEvent } from '@/lib/analytics';
import { DM_NAV_ENABLED } from '@/lib/dm-availability';
import * as Linking from 'expo-linking';
import { Alert, Share } from 'react-native';
import { supabase } from '@/lib/supabase';

export type SharePublishedCollectionInput = {
  postId: string;
  title: string;
  source?: string;
};

type ShareOverallCollectionInput = {
  category: string;
  collectionOptionId?: string;
  topic?: string;
  title: string;
  source?: string;
};


const PUBLIC_SHARE_ENABLED =
  !__DEV__ &&
  process.env.EXPO_PUBLIC_SUPABASE_URL?.replace(/\/$/, '') ===
    'https://nxtowcheatxouypzqkzc.supabase.co';

const PUBLIC_SHARE_ORIGIN = 'https://top3taste.com';

async function preparePublicShareUrl(
  postId: string
): Promise<string> {
  const supabaseUrl =
    process.env.EXPO_PUBLIC_SUPABASE_URL?.replace(/\/$/, '');

  if (
    supabaseUrl !==
    'https://nxtowcheatxouypzqkzc.supabase.co'
  ) {
    throw new Error('Production environment required');
  }

  const collectionId = postId
    .replace(/^post-/, '')
    .toLowerCase();

  if (
    !/^post-/.test(postId) ||
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(collectionId)
  ) {
    throw new Error('Invalid collection');
  }

  const { data, error } =
    await supabase.auth.getSession();

  if (error || !data.session?.access_token) {
    throw new Error('Sign-in required');
  }

  const controller = new AbortController();
  const timeout = setTimeout(
    () => controller.abort(),
    15000
  );

  try {
    const response = await fetch(
      `${PUBLIC_SHARE_ORIGIN}/share/${collectionId}/prepare`,
      {
        method: 'POST',
        headers: {
          Authorization:
            `Bearer ${data.session.access_token}`,
        },
        redirect: 'error',
        signal: controller.signal,
      }
    );

    console.info(
      '[Public sharing] Preparation HTTP:',
      response.status
    );

    if (response.status === 404) {
      throw new Error('Not available for public sharing');
    }

    if (!response.ok) {
      const detail = await response.json().catch(() => null);

      const knownErrors = [
        'Unable to verify session',
        'Unable to verify ownership',
        'Unable to prepare share link'
      ];

      console.info(
        '[Public sharing] Server error:',
        knownErrors.includes(detail?.error)
          ? detail.error
          : 'Unrecognized server response'
      );

      throw new Error('Unable to prepare sharing link');
    }

    const result = await response.json();
    const expectedPath = `/share/${collectionId}`;

    const validNamed =
      result.mode === 'named' &&
      result.path === expectedPath;

    const validPersonal =
      result.mode === 'mine' &&
      typeof result.path === 'string' &&
      result.path.startsWith(
        `${expectedPath}?share=mine&sig=`
      ) &&
      /^[a-f0-9]{64}$/.test(
        result.path.slice(
          `${expectedPath}?share=mine&sig=`.length
        )
      );

    if (!validNamed && !validPersonal) {
      throw new Error('Invalid sharing response');
    }

    console.info(
      '[Public sharing] Verified mode:',
      result.mode
    );

    return `${PUBLIC_SHARE_ORIGIN}${result.path}`;
  } finally {
    clearTimeout(timeout);
  }
}

export function createPublishedCollectionUrl(
  postId: string
): string {
  return Linking.createURL('/published-top3', {
    queryParams: {
      postId,
    },
  });
}

export function createOverallCollectionUrl({
  category,
  topic,
  collectionOptionId,
}: Omit<
  ShareOverallCollectionInput,
  'title' | 'source'
>): string {
  return Linking.createURL('/category-feed', {
    queryParams: {
      category,
      topic: topic?.trim() || 'general',
      view: 'overall',
      ...(collectionOptionId ? { collectionOptionId, type: 'Franchise', collectionScope: 'specific' } : {}),
    },
  });
}

// Production uses the native share sheet until explicit DM release opt-in.
export function getInAppShareCollectionId(postId: string): string | null {
  if (!DM_NAV_ENABLED || !postId.startsWith('post-')) {
    return null;
  }
  return postId.slice('post-'.length) || null;
}

// The native system share sheet is retained for external sharing.
// The choice between sending inside/outside Top 3 belongs to the UI hook.
export async function sharePublishedCollectionOutside({
  postId,
  title,
  source,
}: SharePublishedCollectionInput): Promise<void> {
  try {
    const url = PUBLIC_SHARE_ENABLED
      ? await preparePublicShareUrl(postId)
      : createPublishedCollectionUrl(postId);
    const result = await Share.share(
      PUBLIC_SHARE_ENABLED
        ? { message: url }
        : { title, message: `${title}\n${url}` }
    );
    if (result.action === Share.sharedAction) {
      trackAnalyticsEvent('collection_shared', { source });
    }
  } catch (error) {
    if (PUBLIC_SHARE_ENABLED) {
      console.warn('[Public sharing] Preparation failed');

      Alert.alert(
        'Unable to share',
        error instanceof Error &&
          error.message === 'Not available for public sharing'
          ? 'This list is not available for public sharing.'
          : 'Unable to prepare the link. Please try again.'
      );

      return;
    }

    console.error('Failed to share published collection:', error);
  }
}

// Preserve the exported function for any call sites outside the four
// currently audited share entry points; they still share externally.
export const sharePublishedCollection = sharePublishedCollectionOutside;

export async function shareOverallCollection({
  category,
  topic,
  collectionOptionId,
  title,
  source,
}: ShareOverallCollectionInput): Promise<void> {
  const url = createOverallCollectionUrl({
    category,
    topic,
    collectionOptionId,
  });

  try {
    const result = await Share.share({
      title,
      message: `${title}\n${url}`,
    });

    if (result.action === Share.sharedAction) {
      trackAnalyticsEvent('collection_shared', {
        source,
      });
    }
  } catch (error) {
    console.error(
      'Failed to share overall collection:',
      error
    );
  }
}