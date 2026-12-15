import type { TrendingThemeActivityPost } from '@/types/trending-theme-activity';
import { supabase } from '@/lib/supabase';
import { Post } from '@/types/post';
import { Top3Item } from '@/types/top3-item';
import { Top3List } from '@/types/top3-list';
import { matchesFranchiseCollectionIdentity } from '@/services/movie-franchise-eligibility';

type CollectionStatus = 'draft' | 'published';

type CollectionRow = {
  id: string;
  user_id: string;
  category: string;
  type: string | null;
  topic: string | null;
  theme_id: string | null;
  collection_option_id: string | null;
  title: string;
  status: CollectionStatus;
  items: unknown;
  published_at: string | null;
  created_at: string;
  updated_at: string;
};

type CreateCollectionInput = {
  userId: string;
  category: string;
  type?: string;
  topic?: string;
  themeId?: string;
  collectionOptionId?: string;
  title: string;
  items?: Top3List['items'];
};

type UpdateCollectionInput = {
  category?: string;
  type?: string;
  topic?: string;
  themeId?: string;
  collectionOptionId?: string;
  title?: string;
  items?: Top3List['items'];
};

export type CollectionSummary = {
  id: string;
  title: string;
};

function normalizeItems(
  items: unknown
): Top3List['items'] {
  if (!Array.isArray(items)) {
    return [null, null, null];
  }

  const normalizedItems = items
    .slice(0, 3)
    .map((item): Top3Item | null => {
      if (
        !item ||
        typeof item !== 'object' ||
        !('id' in item) ||
        !('title' in item) ||
        typeof item.id !== 'string' ||
        typeof item.title !== 'string'
      ) {
        return null;
      }

      return item as Top3Item;
    });

  while (normalizedItems.length < 3) {
    normalizedItems.push(null);
  }

  return normalizedItems as Top3List['items'];
}

function normalizeIdentityValue(
  value?: string | null
): string {
  const normalizedValue =
    value?.trim().toLowerCase() ?? '';

  return normalizedValue || 'general';
}

function normalizeOptionalValue(
  value?: string
): string | null {
  const trimmedValue = value?.trim();

  return trimmedValue
    ? trimmedValue
    : null;
}

function collectionMatchesIdentity(
  collection: Top3List,
  input: Pick<
    CreateCollectionInput,
    | 'category'
    | 'type'
    | 'topic'
    | 'collectionOptionId'
  >
): boolean {
  const collectionOptionId =
    normalizeOptionalValue(
      collection.collectionOptionId
    );
  const inputCollectionOptionId =
    normalizeOptionalValue(
      input.collectionOptionId
    );

  const franchiseMatch = matchesFranchiseCollectionIdentity(collectionOptionId, inputCollectionOptionId);
  if (franchiseMatch !== undefined) return franchiseMatch;

  if (
    collectionOptionId &&
    inputCollectionOptionId
  ) {
    return (
      collectionOptionId.toLowerCase() ===
      inputCollectionOptionId.toLowerCase()
    );
  }

  return (
    normalizeIdentityValue(
      collection.category
    ) ===
      normalizeIdentityValue(
        input.category
      ) &&
    normalizeIdentityValue(
      collection.type
    ) ===
      normalizeIdentityValue(
        input.type
      ) &&
    normalizeIdentityValue(
      collection.topic
    ) ===
      normalizeIdentityValue(
        input.topic
      )
  );
}

function mapCollectionRow(
  row: CollectionRow
): Top3List {
  return {
    id: row.id,
    category: row.category,
    type: row.type ?? undefined,
    topic: row.topic ?? undefined,
    themeId: row.theme_id ?? undefined,
    collectionOptionId:
      row.collection_option_id ?? undefined,
    title: row.title,
    items: normalizeItems(row.items),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    publishedAt:
      row.published_at ?? undefined,
  };
}

function mapPublishedCollectionRowToPost(
  row: CollectionRow
): Post {
  const collection = mapCollectionRow(row);

  return {
    id: `post-${collection.id}`,
    authorId: row.user_id,
    collection,
    publishedAt: row.published_at!,
    reactions: 0,
    comments: 0,
  };
}

export async function getCollections(
  userId: string
): Promise<Top3List[]> {
  const { data, error } = await supabase
    .from('collections')
    .select('*')
    .eq('user_id', userId)
    .is('removed_at', null)
    .order('updated_at', {
      ascending: false,
    });

  if (error) {
    throw new Error(
      `Failed to load collections: ${error.message}`
    );
  }

  return (data as CollectionRow[]).map(
    mapCollectionRow
  );
}

export async function hasPublishedCollection(
  userId: string
): Promise<boolean> {
  const { data, error } = await supabase
    .from('collections')
    .select('id')
    .eq('user_id', userId)
    .eq('status', 'published')
    .is('removed_at', null)
    .not('published_at', 'is', null)
    .limit(1);

  if (error) {
    throw new Error(
      `Failed to check published collections: ${error.message}`
    );
  }

  return (data?.length ?? 0) > 0;
}

export async function getPublishedPosts(): Promise<
  Post[]
> {
  const { data, error } = await supabase
    .from('collections')
    .select('*')
    .eq('status', 'published')
    .is('removed_at', null)
    .not('published_at', 'is', null)
    .order('published_at', {
      ascending: false,
    });

  if (error) {
    throw new Error(
      `Failed to load published posts: ${error.message}`
    );
  }

  return (data as CollectionRow[]).map(
    mapPublishedCollectionRowToPost
  );
}

// Fetch only the fields needed for Theme rankings.
// Keep this separate from the user-facing Feed query.
//
// Supabase/PostgREST may cap individual query responses.
// Paging prevents unrelated Feed activity from silently
// excluding qualifying Themes.
export async function getRecentPublishedThemeActivity(): Promise<
  TrendingThemeActivityPost[]
> {
  const cutoff = new Date(
    Date.now() - 30 * 24 * 60 * 60 * 1000
  ).toISOString();

  const pageSize = 500;
  const results: TrendingThemeActivityPost[] = [];

  for (let offset = 0; ; offset += pageSize) {
    const { data, error } = await supabase
      .from('collections')
      .select(
        'id,user_id,category,theme_id,collection_option_id,published_at'
      )
      .eq('status', 'published')
      .is('removed_at', null)
      .not('published_at', 'is', null)
      .gte('published_at', cutoff)
      .or(
        'theme_id.not.is.null,collection_option_id.not.is.null'
      )
      .order('published_at', { ascending: false })
      .order('id', { ascending: false })
      .range(offset, offset + pageSize - 1);

    if (error) {
      throw new Error(
        `Failed to load Trending Theme activity: ${error.message}`
      );
    }

    const rows = data ?? [];

    for (const row of rows) {
      if (
        !row.user_id ||
        !row.published_at ||
        (!row.theme_id && !row.collection_option_id)
      ) {
        continue;
      }

      results.push({
        authorId: row.user_id,
        publishedAt: row.published_at,
        collection: {
          category: row.category,
          themeId: row.theme_id ?? undefined,
          collectionOptionId:
            row.collection_option_id ?? undefined,
        },
      });
    }

    if (rows.length < pageSize) {
      break;
    }
  }

  return results;
}

export async function getPublishedPostsByUser(
  userId: string
): Promise<Post[]> {
  const { data, error } = await supabase
    .from('collections')
    .select('*')
    .eq('user_id', userId)
    .eq('status', 'published')
    .is('removed_at', null)
    .not('published_at', 'is', null)
    .order('published_at', {
      ascending: false,
    });

  if (error) {
    throw new Error(
      `Failed to load published posts: ${error.message}`
    );
  }

  return (data as CollectionRow[]).map(
    mapPublishedCollectionRowToPost
  );
}

export async function getCollectionsByIds(
  collectionIds: string[]
): Promise<CollectionSummary[]> {
  const uniqueCollectionIds = Array.from(
    new Set(
      collectionIds
        .map((collectionId) =>
          collectionId.trim()
        )
        .filter(Boolean)
    )
  );

  if (uniqueCollectionIds.length === 0) {
    return [];
  }

  const { data, error } = await supabase
    .from('collections')
    .select(
      `
        id,
        title
      `
    )
    .in('id', uniqueCollectionIds)
    .is('removed_at', null);

  if (error) {
    throw new Error(
      `Failed to load collection summaries: ${error.message}`
    );
  }

  return (
    data as CollectionSummary[]
  ) ?? [];
}

export async function createCollection(
  input: CreateCollectionInput
): Promise<Top3List> {
  const now = new Date().toISOString();

  const normalizedType =
    normalizeOptionalValue(input.type);

  const normalizedTopic =
    normalizeOptionalValue(input.topic);

  const normalizedThemeId =
    normalizeOptionalValue(input.themeId);

  const normalizedCollectionOptionId =
    normalizeOptionalValue(
      input.collectionOptionId
    );

  const { data, error } = await supabase
    .from('collections')
    .insert({
      user_id: input.userId,
      category: input.category.trim(),
      type: normalizedType,
      topic: normalizedTopic,
      theme_id: normalizedThemeId,
      collection_option_id:
        normalizedCollectionOptionId,
      title: input.title,
      status: 'draft',
      items:
        input.items ?? [null, null, null],
      updated_at: now,
    })
    .select()
    .single();

  if (!error) {
    return mapCollectionRow(
      data as CollectionRow
    );
  }

  if (error.code !== '23505') {
    throw new Error(
      `Failed to create collection: ${error.message}`
    );
  }

  const existingCollections =
    await getCollections(input.userId);

  const existingCollection =
    existingCollections.find(
      (collection) =>
        collectionMatchesIdentity(
          collection,
          input
        )
    );

  if (!existingCollection) {
    throw new Error(
      `Failed to create collection: ${error.message}`
    );
  }

  return existingCollection;
}

export async function updateCollection(
  collectionId: string,
  input: UpdateCollectionInput
): Promise<Top3List> {
  const updates: {
    category?: string;
    type?: string | null;
    topic?: string | null;
    theme_id?: string | null;
    collection_option_id?: string | null;
    title?: string;
    items?: Top3List['items'];
    updated_at: string;
  } = {
    updated_at: new Date().toISOString(),
  };

  if (input.category !== undefined) {
    updates.category = input.category.trim();
  }

  if (input.type !== undefined) {
    updates.type =
      normalizeOptionalValue(input.type);
  }

  if (input.topic !== undefined) {
    updates.topic =
      normalizeOptionalValue(input.topic);
  }

  if (input.themeId !== undefined) {
    updates.theme_id =
      normalizeOptionalValue(input.themeId);
  }

  if (
    input.collectionOptionId !== undefined
  ) {
    updates.collection_option_id =
      normalizeOptionalValue(
        input.collectionOptionId
      );
  }

  if (input.title !== undefined) {
    updates.title = input.title;
  }

  if (input.items !== undefined) {
    updates.items = input.items;
  }

  const { data, error } = await supabase
    .from('collections')
    .update(updates)
    .eq('id', collectionId)
    .select()
    .single();

  if (error) {
    throw new Error(
      `Failed to update collection: ${error.message}`
    );
  }

  return mapCollectionRow(
    data as CollectionRow
  );
}

export async function publishCollection(
  collectionId: string,
  items?: Top3List['items']
): Promise<Top3List> {
  const now = new Date().toISOString();

  const updates: {
    status: 'published';
    published_at: string;
    updated_at: string;
    items?: Top3List['items'];
  } = {
    status: 'published',
    published_at: now,
    updated_at: now,
  };

  if (items !== undefined) {
    updates.items = items;
  }

  const { data, error } = await supabase
    .from('collections')
    .update(updates)
    .eq('id', collectionId)
    .select()
    .single();

  if (error) {
    throw new Error(
      `Failed to publish collection: ${error.message}`
    );
  }

  return mapCollectionRow(
    data as CollectionRow
  );
}

export async function deleteCollection(
  collectionId: string
): Promise<void> {
  const { error } = await supabase
    .from('collections')
    .delete()
    .eq('id', collectionId);

  if (error) {
    throw new Error(
      `Failed to delete collection: ${error.message}`
    );
  }
}
