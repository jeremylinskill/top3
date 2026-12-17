import { getBrowsableMovieFranchises } from '@/services/movie-franchise-eligibility';
import { TOP3_CATEGORIES, type CategoryId, type Top3Topic } from '@/constants/top3-categories';
import type {
  CollectionOption,
  CollectionOptionKind,
} from '@/types/collection-option';

export type NotificationDestination =
  | {
      categoryId: CategoryId;
      kind: 'overall';
    }
  | {
      categoryId: CategoryId;
      kind: CollectionOptionKind;
      optionId: string;
    }
  | {
      categoryId: CategoryId;
      kind: 'genre';
      optionId: string; // TOP3_CATEGORIES topic ID, not collection_options ID
    };

export function destinationFromCollectionOption(
  option: CollectionOption
): NotificationDestination {
  return {
    categoryId: option.categoryId,
    kind: option.kind,
    optionId: option.id,
  };
}

export function resolveDestinationGenre(
  destination: NotificationDestination
): Top3Topic | null {
  if (destination.kind !== 'genre') return null;
  const category = TOP3_CATEGORIES.find(item => item.id === destination.categoryId);
  return category?.topics.find(topic =>
    topic.id !== 'general' && topic.id === destination.optionId
  ) ?? null;
}

export function resolveDestinationOption(
  destination: NotificationDestination,
  options: readonly CollectionOption[]
): CollectionOption | null {
  if (destination.kind === 'overall' || destination.kind === 'genre') {
    return null;
  }

  return (
    options.find(
      (option) =>
        option.active &&
        option.id === destination.optionId &&
        option.categoryId === destination.categoryId &&
        option.kind === destination.kind &&
        (destination.kind !== 'franchise' || getBrowsableMovieFranchises([option]).length === 1)
    ) ?? null
  );
}

/** Untrusted campaign payloads and stored announcement destinations share this parser. */
export function parseCampaignDestination(value: unknown): NotificationDestination | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const { categoryId, kind, optionId } = value as Record<string, unknown>;
  const category = TOP3_CATEGORIES.find(item => item.id === categoryId);
  if (!category) return null;
  if (kind === 'overall' && (optionId === undefined || optionId === null)) {
    return { categoryId: category.id, kind };
  }
  if ((kind === 'type' || kind === 'theme' || kind === 'genre' || kind === 'franchise') &&
      typeof optionId === 'string' && optionId.trim().length > 0) {
    if (kind === 'franchise' && (category.id !== 'movies' ||
        !/^movies-franchise-[a-z0-9]+(-[a-z0-9]+)*$/.test(optionId) || optionId.length > 100)) return null;
    return { categoryId: category.id, kind, optionId };
  }
  return null;
}
