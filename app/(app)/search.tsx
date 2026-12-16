import ActionSheet from '@/components/action-sheet';
import AuthProviderButton from '@/components/auth-provider-button';
import AppText from '@/components/app-text';
import ArtworkThumbnail from '@/components/artwork-thumbnail';
import Chip from '@/components/chip';
import { MediaPreviewItemButton } from '@/components/media-preview-button';
import PageHeader from '@/components/page-header';
import PrimaryButton from '@/components/primary-button';
import ScreenHeader, { SCREEN_HEADER_HEIGHT } from '@/components/screen-header';
import SearchInput from '@/components/search-input';
import SuggestMusicianSheet from '@/components/suggest-musician-sheet';
import SearchResultSkeleton from '@/components/search-result-skeleton';
import SegmentedControl from '@/components/segmented-control';
import { getCategoryArtworkRule } from '@/constants/category-artwork-rules';
import { TOP3_CATEGORIES } from '@/constants/top3-categories';
import { TOP3_THEME_SUGGESTIONS } from '@/constants/top3-theme-suggestions';
import { useCollectionOptions } from '@/context/collection-options-context';
import { useOnboardingCollection } from '@/context/onboarding-collection-context';
import { useSavedItems } from '@/context/saved-items-context';
import { useTop3 } from '@/context/top3-context';
import { useAppColors } from '@/hooks/use-app-colors';
import { useHomeStickyHeader } from '@/hooks/use-home-sticky-header';
import Reanimated from 'react-native-reanimated';
import { trackAnalyticsEvent } from '@/lib/analytics';
import { stopAllMediaPreviewsFromCoordinator } from '@/lib/media-preview-coordinator';
import { submitMusicianSuggestion } from '@/lib/supabase/musician-suggestions';
import { getApprovedMusicianIdsForRole } from '@/lib/supabase/musicians';
import {
  getPopularMoviePeople,
  searchMoviePeople,
} from '@/providers/movies-and-tv';
import {
  getPopularSuggestionsByCategory,
  getSearchProvider,
  getMusicianRole,
} from '@/providers/search';
import {
  fetchCollectionOptionSuggestions,
  getCachedCollectionOptionSuggestions,
} from '@/services/collection-option-service';
import { getPublishedPosts } from '@/services/post-service';
import { verifySavedEligibility } from '@/services/saved-item-eligibility';
import {
  filterFranchiseMovies,
  isMovieFranchiseSelection,
  verifyFranchiseMovie,
} from '@/services/movie-franchise-eligibility';
import {
  getObjectiveMovieThemeConstraint,
  verifyObjectiveMovieThemeItem,
} from '@/services/objective-movie-theme-eligibility';
import { Top3Item } from '@/types/top3-item';
import { formatCollectionDisplayTitle } from '@/utils/build-collection-title';
import {
  getTop3ItemMetadata,
} from '@/utils/top3-item-metadata';
import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { type ComponentRef, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  Animated,
  Keyboard,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableWithoutFeedback,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
type SearchSource = 'search' | 'saved';
const MUSICIAN_SUGGESTION_LABELS = {
  vocalist: 'Suggest a Vocalist',
  guitarist: 'Suggest a Guitarist',
  drummer: 'Suggest a Drummer',
  bassist: 'Suggest a Bassist',
  mc: 'Suggest an MC',
  dj: 'Suggest a DJ',
} as const;

const MINIMUM_SEARCH_LENGTH = 2;
const MINIMUM_COLLECTIONS_FOR_POPULARITY = 50;
const SEARCH_CACHE = new Map<string, Top3Item[]>();
const CATEGORY_SUGGESTIONS: Record<
  string,
  Top3Item[]
> = {
  movies: [
    {
      id: 'fallback-movies-the-godfather',
      title: 'The Godfather',
    },
    {
      id: 'fallback-movies-parasite',
      title: 'Parasite',
    },
    {
      id: 'fallback-movies-spirited-away',
      title: 'Spirited Away',
    },
    {
      id: 'fallback-movies-the-dark-knight',
      title: 'The Dark Knight',
    },
    {
      id: 'fallback-movies-everything-everywhere-all-at-once',
      title: 'Everything Everywhere All at Once',
    },
  ],
  tv: [
    {
      id: 'fallback-tv-breaking-bad',
      title: 'Breaking Bad',
    },
    {
      id: 'fallback-tv-the-bear',
      title: 'The Bear',
    },
    {
      id: 'fallback-tv-succession',
      title: 'Succession',
    },
    {
      id: 'fallback-tv-severance',
      title: 'Severance',
    },
    {
      id: 'fallback-tv-the-last-of-us',
      title: 'The Last of Us',
    },
  ],
  books: [
    {
      id: 'fallback-books-the-hobbit',
      title: 'The Hobbit',
    },
    {
      id: 'fallback-books-dune',
      title: 'Dune',
    },
    {
      id: 'fallback-books-the-handmaids-tale',
      title: 'The Handmaid’s Tale',
    },
    {
      id: 'fallback-books-project-hail-mary',
      title: 'Project Hail Mary',
    },
    {
      id: 'fallback-books-the-great-gatsby',
      title: 'The Great Gatsby',
    },
  ],
  games: [
    {
      id: 'fallback-games-the-legend-of-zelda',
      title: 'The Legend of Zelda',
    },
    {
      id: 'fallback-games-baldurs-gate-3',
      title: 'Baldur’s Gate 3',
    },
    {
      id: 'fallback-games-red-dead-redemption-2',
      title: 'Red Dead Redemption 2',
    },
    {
      id: 'fallback-games-hades',
      title: 'Hades',
    },
    {
      id: 'fallback-games-the-last-of-us',
      title: 'The Last of Us',
    },
  ],
};
function normalizeValue(value?: string) {
  return value?.trim().toLowerCase() ?? '';
}
export default function SearchScreen() {
  const colors = useAppColors();
  const insets = useSafeAreaInsets();
  // Reanimated.ScrollView exposes an animated wrapper ref, not a plain RN
  // ScrollView instance. Keep the correct wrapper type for the ref prop.
  const scrollViewRef = useRef<ComponentRef<typeof Reanimated.ScrollView>>(null);

  // Search retains its own scroll ref, keyboard management and tab reset.
  // Only the decorative header follows the existing UI-thread scroll hook.
  const ignoreSearchTabScroll = useCallback((_y: number) => {}, []);
  const ignoreSearchHeaderState = useCallback((_scrolled: boolean) => {}, []);
  const { scrollHandler: onStickySearchScroll, headerStyle: stickySearchHeaderStyle } =
    useHomeStickyHeader(ignoreSearchTabScroll, ignoreSearchHeaderState);

  const params = useLocalSearchParams();
  const rank = params.rank;
  const sourceParam = Array.isArray(params.source)
    ? params.source[0]
    : params.source;
  const {
    currentList,
    setItemAtRank: setCurrentListItemAtRank,
    saveFirstItemForPendingList,
  } = useTop3();
  const {
    getOptionById,
  } = useCollectionOptions();
  const {
    collection: onboardingCollection,
    setItemAtRank: setOnboardingItemAtRank,
  } = useOnboardingCollection();
  const {
    savedItems,
    isLoading: isLoadingSavedItems,
    hasLoadError: hasSavedItemsLoadError,
    retrySavedItemsLoad,
  } = useSavedItems();
  const isOnboardingSearch =
    sourceParam === 'onboarding';
  const activeCollection =
    isOnboardingSearch
      ? onboardingCollection
      : currentList;
  // Onboarding uses the same Type/Theme provider identity as regular Create.
  const activeCollectionOption =
    activeCollection?.collectionOptionId
      ? getOptionById(activeCollection.collectionOptionId)
      : undefined;
  const isFranchise = isMovieFranchiseSelection(
    activeCollection?.collectionOptionId, activeCollectionOption
  );
  const musicianRole = getMusicianRole(activeCollectionOption);
  const objectiveMovieThemeConstraint = useMemo(
    () => getObjectiveMovieThemeConstraint(activeCollectionOption),
    [activeCollectionOption]
  );
  const suggestMusicianLabel = musicianRole
    ? MUSICIAN_SUGGESTION_LABELS[musicianRole]
    : 'Suggest a Musician';
  const [isSuggestMusicianVisible, setIsSuggestMusicianVisible] = useState(false);
  const [activeSource, setActiveSource] =
    useState<SearchSource>('search');
  const [searchQuery, setSearchQuery] = useState('');
  const [
    isDuplicateSelectionVisible,
    setIsDuplicateSelectionVisible,
  ] = useState(false);
  const [searchResults, setSearchResults] = useState<Top3Item[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [searchError, setSearchError] =
    useState<string | null>(null);
  const [
    suggestionPool,
    setSuggestionPool,
  ] = useState<Top3Item[]>([]);
  const [
    popularSuggestions,
    setPopularSuggestions,
  ] = useState<Top3Item[]>([]);
  const [
    isLoadingSuggestions,
    setIsLoadingSuggestions,
  ] = useState(true);
  const [
    remoteOptionSuggestions,
    setRemoteOptionSuggestions,
  ] = useState<Top3Item[]>([]);
  const [
    seenSuggestionIds,
    setSeenSuggestionIds,
  ] = useState<string[]>([]);
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const suggestionsOpacity =
    useRef(new Animated.Value(1)).current;
  const suggestionsTranslateY =
    useRef(new Animated.Value(0)).current;
  const shuffleRotation =
    useRef(new Animated.Value(0)).current;
  const isShuffling = useRef(false);
  // DEFER_LIST_CREATION_UNTIL_FIRST_ITEM_20261025
  const isSavingFirstItemRef = useRef(false);
  const latestSearchId = useRef(0);
  const trackedSearchKeys = useRef(
    new Set<string>()
  );
  const selectedCategory = TOP3_CATEGORIES.find(
    (category) => category.id === activeCollection?.category
  );
  const savedCategoryCandidates = useMemo(() => {
    if (!selectedCategory) {
      return [];
    }
    // Filtering by the selected Genre or Type happens in the Saved
    // eligibility verifier below, not via the original source topic.
    const isPeopleCollection =
      activeCollection?.category === 'movies' &&
      ((activeCollectionOption?.providerKey === 'tmdb' &&
        activeCollectionOption.providerMode === 'movie_person') ||
        normalizeValue(activeCollection?.type) ===
          'actors' ||
        normalizeValue(activeCollection?.type) ===
          'directors');
    return savedItems
      .filter(
        (savedItem) =>
          savedItem.category ===
            selectedCategory.id &&
          (isPeopleCollection
            ? savedItem.item.id.startsWith('person-')
            : !savedItem.item.id.startsWith('person-'))
      )
      .sort(
        (first, second) =>
          new Date(second.createdAt).getTime() -
          new Date(first.createdAt).getTime()
      );
  }, [
    activeCollection?.category,
    activeCollection?.topic,
    activeCollection?.type,
    activeCollectionOption,
    savedItems,
    selectedCategory,
  ]);
  // Start checking classifications as soon as the screen opens so the
  // Saved badge has the correct count before Saved is tapped.
  // Never alter saved records. Cap concurrent catalogue lookups.
  const [savedEligibility, setSavedEligibility] = useState<{
    key: string;
    ids: Set<string>;
    unknownCount: number;
  } | null>(null);
  const isSavedMoviePeople =
    selectedCategory?.id === 'movies' &&
    (activeCollectionOption?.providerMode === 'movie_person' ||
      ['actors', 'directors'].includes(normalizeValue(activeCollection?.type)));
  const savedNeedsEligibility =
    isFranchise ||
    (!musicianRole && !isSavedMoviePeople &&
      (Boolean(objectiveMovieThemeConstraint) ||
        (activeCollectionOption?.kind !== 'theme' &&
          (activeCollectionOption?.kind === 'type' ||
            Boolean(activeCollection?.topic &&
              normalizeValue(activeCollection.topic) !== 'general')))));
  const savedEligibilityKey = JSON.stringify([
    selectedCategory?.id ?? '',
    activeCollection?.collectionOptionId ?? '',
    activeCollectionOption?.id ?? '',
    activeCollection?.topic ?? '',
    objectiveMovieThemeConstraint,
    isFranchise ? activeCollectionOption?.providerConfig ?? null : null,
    savedCategoryCandidates.map((item) => [item.id, item.item.id]),
  ]);

  useEffect(() => {
    if (
      !savedNeedsEligibility ||
      isLoadingSavedItems ||
      savedCategoryCandidates.length === 0
    ) return;
    let cancelled = false;
    const controller = new AbortController();
    void (async () => {
      const ids = new Set<string>();
      let unknownCount = 0;
      let nextIndex = 0;
      const worker = async () => {
        while (!cancelled && nextIndex < savedCategoryCandidates.length) {
          const item = savedCategoryCandidates[nextIndex++];
          const outcome = isFranchise
            ? verifyFranchiseMovie(item.item, activeCollectionOption)
            : objectiveMovieThemeConstraint
            ? await verifyObjectiveMovieThemeItem(
                item.item,
                objectiveMovieThemeConstraint,
                controller.signal
              )
            : await verifySavedEligibility(
                item,
                activeCollectionOption,
                activeCollection?.topic,
                controller.signal
              );
          if (outcome === 'match') ids.add(item.id);
          if (outcome === 'unknown') unknownCount++;
        }
      };
      await Promise.all(
        Array.from({ length: Math.min(3, savedCategoryCandidates.length) },
          () => worker())
      );
      if (!cancelled) {
        setSavedEligibility({ key: savedEligibilityKey, ids, unknownCount });
      }
    })().catch((error) => {
      if (!cancelled) {
        console.error('Saved eligibility verification failed:', error);
        setSavedEligibility({
          key: savedEligibilityKey,
          ids: new Set(),
          unknownCount: savedCategoryCandidates.length,
        });
      }
    });
    return () => { cancelled = true; controller.abort(); };
  }, [
    savedNeedsEligibility,
    isFranchise,
    isLoadingSavedItems,
    savedCategoryCandidates,
    objectiveMovieThemeConstraint,
    activeCollectionOption,
    activeCollection?.topic,
    savedEligibilityKey,
  ]);
  const isSavedEligibilityLoading =
    savedNeedsEligibility &&
    !isLoadingSavedItems && savedCategoryCandidates.length > 0 &&
    savedEligibility?.key !== savedEligibilityKey;

  const savedMusicianIds = useMemo(
    () =>
      [
        ...new Set(
          savedCategoryCandidates
            .map((savedItem) => savedItem.item.id)
            .filter((id) => id.startsWith('musician-'))
        ),
      ].sort(),
    [savedCategoryCandidates]
  );

  const [savedRoleRetry, setSavedRoleRetry] = useState(0);
  const savedRoleLookupKey =
    musicianRole && savedMusicianIds.length > 0
      ? JSON.stringify([
          musicianRole,
          savedMusicianIds,
          savedRoleRetry,
        ])
      : null;

  const [savedRoleLookup, setSavedRoleLookup] = useState<{
    key: string;
    ids: Set<string>;
    hasError: boolean;
  } | null>(null);

  useEffect(() => {
    if (
      !musicianRole ||
      !savedRoleLookupKey ||
      isLoadingSavedItems
    ) {
      return;
    }

    let cancelled = false;

    void getApprovedMusicianIdsForRole(
      musicianRole,
      savedMusicianIds
    )
      .then((ids) => {
        if (!cancelled) {
          setSavedRoleLookup({
            key: savedRoleLookupKey,
            ids,
            hasError: false,
          });
        }
      })
      .catch((error) => {
        console.error(
          'Failed to load saved musician roles:',
          error
        );

        if (!cancelled) {
          setSavedRoleLookup({
            key: savedRoleLookupKey,
            ids: new Set(),
            hasError: true,
          });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [
    musicianRole,
    savedMusicianIds,
    savedRoleLookupKey,
    isLoadingSavedItems,
  ]);

  const isSavedRoleLoading = Boolean(
    savedRoleLookupKey &&
      savedRoleLookup?.key !== savedRoleLookupKey
  );

  const hasSavedRoleError = Boolean(
    savedRoleLookupKey &&
      savedRoleLookup?.key === savedRoleLookupKey &&
      savedRoleLookup.hasError
  );

  const savedCategoryItems = useMemo(() => {
    const eligibleCandidates = savedNeedsEligibility
      ? (savedEligibility?.key === savedEligibilityKey
          ? savedCategoryCandidates.filter((savedItem) =>
              savedEligibility.ids.has(savedItem.id))
          : [])
      : savedCategoryCandidates;
    if (isFranchise) {
      return eligibleCandidates.filter(savedItem =>
        verifyFranchiseMovie(savedItem.item, activeCollectionOption) === 'match');
    }
    if (!musicianRole) {
      return eligibleCandidates;
    }

    if (
      !savedRoleLookupKey ||
      savedRoleLookup?.key !== savedRoleLookupKey ||
      savedRoleLookup.hasError
    ) {
      return [];
    }

    return eligibleCandidates.filter((savedItem) =>
      savedRoleLookup.ids.has(savedItem.item.id)
    );
  }, [
    musicianRole,
    savedCategoryCandidates,
    savedRoleLookupKey,
    savedRoleLookup,
    savedNeedsEligibility,
    savedEligibility,
    savedEligibilityKey,
    isFranchise,
    activeCollectionOption,
  ]);

  const configuredType =
    selectedCategory?.types?.find(
      (type) =>
        type.name.toLowerCase() ===
        activeCollection?.type?.toLowerCase()
    );
  const normalizedActiveType =
    normalizeValue(activeCollection?.type);
  const configuredMoviePeopleType =
    activeCollectionOption?.providerKey === 'tmdb' &&
    activeCollectionOption.providerMode === 'movie_person' &&
    typeof activeCollectionOption.providerConfig.personType === 'string'
      ? normalizeValue(
          activeCollectionOption.providerConfig.personType
        )
      : '';
  const moviePeopleType =
    configuredMoviePeopleType === 'actors' ||
    configuredMoviePeopleType === 'directors'
      ? configuredMoviePeopleType
      : normalizedActiveType;
  const isMoviePeopleType =
    activeCollection?.category === 'movies' &&
    (moviePeopleType === 'actors' ||
      moviePeopleType === 'directors');
  const remoteType =
    activeCollectionOption?.kind === 'type'
      ? {
          id: activeCollectionOption.id,
          name: activeCollectionOption.name,
          icon: selectedCategory?.icon ?? '⭐',
          searchItemName:
            selectedCategory?.name
              ?.replace(/s$/i, '')
              .toLowerCase() ?? 'item',
          topics:
            selectedCategory?.topics ?? [],
        }
      : undefined;
  const selectedType =
    configuredType ??
    (isMoviePeopleType
      ? {
          id:
            activeCollectionOption?.id ??
            moviePeopleType,
          name:
            activeCollectionOption?.name ??
            (moviePeopleType === 'actors'
              ? 'Actors'
              : 'Directors'),
          icon: '🎭',
          searchItemName:
            moviePeopleType === 'actors'
              ? 'actor'
              : 'director',
          topics: selectedCategory?.topics ?? [],
        }
      : remoteType);
  const availableTopics =
    isMoviePeopleType
      ? selectedCategory?.topics ?? []
      : selectedType?.topics ??
        selectedCategory?.topics ??
        [];
  const matchedTopic =
    availableTopics.find(
      (topic) =>
        topic.name.toLowerCase() ===
        activeCollection?.topic?.toLowerCase()
    );
  const selectedTopic =
    matchedTopic ??
    availableTopics.find(
      (topic) => topic.id === 'general'
    );
  const activeTopicName =
    activeCollection?.topic?.trim();
  const isCustomTopic =
    Boolean(activeTopicName) &&
    !matchedTopic;
  const bundledCuratedSuggestions = useMemo(
    () =>
      activeTopicName
        ? TOP3_THEME_SUGGESTIONS[
            normalizeValue(activeTopicName)
          ] ?? []
        : [],
    [activeTopicName]
  );
  const curatedOptionSuggestions = useMemo(
    () =>
      remoteOptionSuggestions.length > 0
        ? remoteOptionSuggestions
        : bundledCuratedSuggestions,
    [
      remoteOptionSuggestions,
      bundledCuratedSuggestions,
    ]
  );
  const categoryName = selectedCategory?.name ?? 'Items';
  const artworkRule =
    getCategoryArtworkRule(
      activeCollection?.category ?? ''
    );
  const topicName =
    isCustomTopic
      ? activeTopicName
      : selectedTopic?.id === 'general' &&
          selectedType
        ? selectedType.name
        : selectedTopic?.name;
  const savedSelectionName =
    selectedType
      ? selectedType.name
      : normalizeValue(activeCollection?.topic) &&
          normalizeValue(activeCollection?.topic) !==
            'general' &&
          topicName
        ? topicName
        : categoryName;
  const searchItemName =
    isMoviePeopleType
      ? selectedType?.searchItemName ?? 'person'
      : selectedTopic?.searchItemName ??
        selectedType?.searchItemName ??
        'item';
  const searchIcon =
    isMoviePeopleType
      ? selectedType?.icon ?? '🎭'
      : selectedTopic?.icon ??
        selectedType?.icon ??
        selectedCategory?.icon ??
        '⭐';
  const placeholderIcon =
    isMoviePeopleType
      ? 'person-outline'
      : selectedCategory?.placeholderIcon ??
        'image-outline';
  const isGeneralTopic =
    selectedTopic?.id === 'general' &&
    !selectedType;
  const fallbackSuggestions =
    isFranchise ||
    isMoviePeopleType ||
    objectiveMovieThemeConstraint ||
    activeCollectionOption?.id?.startsWith('songs-type-') ||
    activeCollectionOption?.id === 'albums-type-soundtracks' ||
    activeCollectionOption?.id === 'albums-type-compilations' ||
    activeCollectionOption?.id === 'albums-type-live' ||
    ((activeCollection?.category === 'albums' ||
      activeCollection?.category === 'songs' ||
      activeCollection?.category === 'podcasts' ||
      activeCollection?.category === 'games') &&
      activeCollectionOption?.kind === 'theme')
      ? []
      : isCustomTopic
        ? curatedOptionSuggestions
        : CATEGORY_SUGGESTIONS[
            activeCollection?.category ?? ''
          ] ?? [];
  const rawSuggestions =
    isLoadingSuggestions
      ? []
      : popularSuggestions.length > 0
        ? popularSuggestions
        : fallbackSuggestions;
  const suggestions = isFranchise
    ? filterFranchiseMovies(rawSuggestions, activeCollectionOption)
    : rawSuggestions;
  const visibleSearchResults = isFranchise
    ? filterFranchiseMovies(searchResults, activeCollectionOption)
    : searchResults;
  const trimmedQuery = searchQuery.trim();
  const canSearch =
    trimmedQuery.length >= MINIMUM_SEARCH_LENGTH;

  useEffect(() => {
    let isMounted = true;
    const optionId =
      activeCollectionOption?.id;

    setRemoteOptionSuggestions([]);

    if (!optionId || isFranchise) {
      return () => {
        isMounted = false;
      };
    }

    const resolvedOptionId = optionId;

    async function loadOptionSuggestions() {
      const cachedSuggestions =
        await getCachedCollectionOptionSuggestions(
          resolvedOptionId
        );

      if (
        isMounted &&
        cachedSuggestions.length > 0
      ) {
        setRemoteOptionSuggestions(
          cachedSuggestions.map(
            (suggestion) => suggestion.item
          )
        );
      }

      try {
        const freshSuggestions =
          await fetchCollectionOptionSuggestions(
            resolvedOptionId
          );

        if (!isMounted) {
          return;
        }

        setRemoteOptionSuggestions(
          freshSuggestions.map(
            (suggestion) => suggestion.item
          )
        );
      } catch (error) {
        if (__DEV__) {
          console.log(
            'Failed to refresh collection option suggestions:',
            error
          );
        }
      }
    }

    void loadOptionSuggestions();

    return () => {
      isMounted = false;
    };
  }, [activeCollectionOption?.id, isFranchise]);

  useEffect(() => {
    let isMounted = true;
    setIsLoadingSuggestions(true);
    setSuggestionPool([]);
    setPopularSuggestions([]);
    setSeenSuggestionIds([]);
    async function loadPopularSuggestions() {
      const categoryId = activeCollection?.category;
      const topic = activeCollection?.topic;
      const themeSuggestions =
        curatedOptionSuggestions;
      function applyThemeSuggestions() {
        const initialSuggestions =
          themeSuggestions.slice(0, 5);
        setSuggestionPool(themeSuggestions);
        setPopularSuggestions(initialSuggestions);
        setSeenSuggestionIds(
          initialSuggestions.map((item) => item.id)
        );
        setIsLoadingSuggestions(false);
      }
      if (!categoryId) {
        setSuggestionPool([]);
        setPopularSuggestions([]);
        setSeenSuggestionIds([]);
        setIsLoadingSuggestions(false);
        return;
      }
      async function loadProviderSuggestions(
        resolvedCategoryId: string
      ) {
        try {
          const providerResults =
            isMoviePeopleType && !isFranchise
              ? await getPopularMoviePeople(
                  moviePeopleType,
                  20
                )
              : await getPopularSuggestionsByCategory(
                  resolvedCategoryId,
                  topic,
                  isFranchise ? 500 : 20,
                  undefined,
                  activeCollectionOption,
                  true
                );
          if (!isMounted) {
            return;
          }
          if (providerResults.length > 0) {
            const initialSuggestions =
              providerResults.slice(0, 5);
            setSuggestionPool(
              providerResults
            );
            setPopularSuggestions(
              initialSuggestions
            );
            setSeenSuggestionIds(
              initialSuggestions.map(
                (item) => item.id
              )
            );
            setIsLoadingSuggestions(false);
            return;
          }
          setSuggestionPool([]);
          setPopularSuggestions([]);
          setSeenSuggestionIds([]);
          setIsLoadingSuggestions(false);
        } catch (error) {
          if (__DEV__) {
            console.log(
              'Failed to load provider suggestions:',
              error
            );
          }
          if (isMounted) {
            setSuggestionPool([]);
            setPopularSuggestions([]);
            setSeenSuggestionIds([]);
            setIsLoadingSuggestions(false);
          }
        }
      }
      // Franchise suggestions must come from the verified provider, never
      // cached theme, community or generic recommendations.
      if (isFranchise) {
        if (activeCollectionOption?.kind === 'franchise') {
          await loadProviderSuggestions(categoryId);
        } else {
          setIsLoadingSuggestions(false);
        }
        return;
      }
      // Curated Album Types use option-specific suggestions only.
      // Avoid unrelated community and general album recommendations.
      if (
        activeCollectionOption?.id?.startsWith('songs-type-') ||
        activeCollectionOption?.id === 'albums-type-soundtracks' ||
        activeCollectionOption?.id === 'albums-type-compilations' ||
        activeCollectionOption?.id === 'albums-type-live' ||
        ((categoryId === 'albums' ||
          categoryId === 'songs' ||
          categoryId === 'podcasts' ||
          categoryId === 'games') &&
          activeCollectionOption?.kind === 'theme')
      ) {
        applyThemeSuggestions();
        return;
      }
      // Objective Movie Themes must not reuse unverified community lists
      // or static fallback suggestions from other movie collections.
      if (isMoviePeopleType || objectiveMovieThemeConstraint) {
        await loadProviderSuggestions(categoryId);
        return;
      }
      try {
        const publishedPosts =
          await getPublishedPosts();
        const normalizedCategory =
          normalizeValue(categoryId);
        const normalizedTopic =
          normalizeValue(topic) || 'general';
        const matchingPosts =
          publishedPosts.filter((post) => {
            const postCategory =
              normalizeValue(
                post.collection.category
              );
            const postTopic =
              normalizeValue(
                post.collection.topic
              ) || 'general';
            return (
              postCategory ===
                normalizedCategory &&
              postTopic === normalizedTopic
            );
          });
        if (
          matchingPosts.length >=
          MINIMUM_COLLECTIONS_FOR_POPULARITY
        ) {
          const scores = new Map<
            string,
            {
              item: Top3Item;
              score: number;
              appearances: number;
            }
          >();
          matchingPosts.forEach((post) => {
            post.collection.items.forEach(
              (item, index) => {
                if (!item) {
                  return;
                }
                const itemKey =
                  item.id?.toString() ||
                  normalizeValue(item.title);
                if (!itemKey) {
                  return;
                }
                const rankScore = 3 - index;
                const existing =
                  scores.get(itemKey);
                scores.set(itemKey, {
                  item,
                  score:
                    (existing?.score ?? 0) +
                    rankScore,
                  appearances:
                    (existing?.appearances ??
                      0) + 1,
                });
              }
            );
          });
          const communitySuggestions =
            Array.from(scores.values())
              .sort((a, b) => {
                if (b.score !== a.score) {
                  return b.score - a.score;
                }
                if (
                  b.appearances !==
                  a.appearances
                ) {
                  return (
                    b.appearances -
                    a.appearances
                  );
                }
                return a.item.title.localeCompare(
                  b.item.title
                );
              })
              .slice(0, 5)
              .map((entry) => entry.item);
          if (
            isMounted &&
            communitySuggestions.length > 0
          ) {
            setSuggestionPool(
              communitySuggestions
            );
            setPopularSuggestions(
              communitySuggestions
            );
            setSeenSuggestionIds(
              communitySuggestions.map(
                (item) => item.id
              )
            );
            setIsLoadingSuggestions(false);
            return;
          }
        }
        if (themeSuggestions.length > 0) {
          applyThemeSuggestions();
          return;
        }
        await loadProviderSuggestions(categoryId);
      } catch (error) {
        if (__DEV__) {
          console.log(
            'Failed to load community suggestions. Falling back to provider suggestions.',
            error
          );
        }
        if (themeSuggestions.length > 0) {
          applyThemeSuggestions();
          return;
        }
        await loadProviderSuggestions(categoryId);
      }
    }
    void loadPopularSuggestions();
    return () => {
      isMounted = false;
    };
  }, [
    activeCollection?.category,
    activeCollection?.topic,
    activeCollection?.type,
    isCustomTopic,
    isMoviePeopleType,
    moviePeopleType,
    objectiveMovieThemeConstraint,
    activeCollectionOption,
    curatedOptionSuggestions,
    isFranchise,
  ]);
  function trackCompletedSearch(
    searchKey: string,
    categoryId: string
  ) {
    if (
      trackedSearchKeys.current.has(
        searchKey
      )
    ) {
      return;
    }
    trackedSearchKeys.current.add(
      searchKey
    );
    trackAnalyticsEvent(
      'search_performed',
      {
        category: categoryId,
      }
    );
  }
  useEffect(() => {
    const effectSearchId =
      ++latestSearchId.current;
    async function loadResults() {
      if (!canSearch) {
        setSearchResults([]);
        setHasSearched(false);
        setSearchError(null);
        setIsLoading(false);
        return;
      }
      const categoryId = activeCollection?.category;
      if (!categoryId) {
        setSearchResults([]);
        setHasSearched(true);
        setSearchError(
          'Search is temporarily unavailable. Please try again.'
        );
        setIsLoading(false);
        return;
      }
      const cacheKey = [
        categoryId,
        activeCollectionOption?.id ?? 'default',
        activeCollection?.type?.trim().toLowerCase() ??
          'general',
        activeCollection?.topic?.trim().toLowerCase() ??
          'general',
        trimmedQuery.toLowerCase(),
      ].join('|');
      // Membership is cloud-managed; never reuse a previous franchise search.
      const cachedResults = isFranchise ? undefined : SEARCH_CACHE.get(cacheKey);
      if (cachedResults) {
        setSearchResults(cachedResults);
        setHasSearched(true);
        setSearchError(null);
        setIsLoading(false);
        trackCompletedSearch(
          cacheKey,
          categoryId
        );
        return;
      }
      const searchProvider =
        isFranchise && activeCollectionOption?.kind !== 'franchise'
          ? undefined
          : isMoviePeopleType && !isFranchise
          ? (query: string, _topic?: string) =>
              searchMoviePeople(
                query,
                moviePeopleType
              )
          : getSearchProvider(
              categoryId,
              activeCollectionOption
            );
      if (!searchProvider) {
        if (__DEV__) {
          console.log(
            `No search provider exists for: ${categoryId}`
          );
        }
        setSearchResults([]);
        setHasSearched(true);
        setSearchError(
          `${categoryName} search is temporarily unavailable.`
        );
        setIsLoading(false);
        return;
      }
      setSearchError(null);
      setIsLoading(true);
      const searchId = effectSearchId;
      try {
        const results = await searchProvider(
          trimmedQuery,
          activeCollectionOption?.kind === 'theme'
            ? undefined
            : activeCollection?.topic
        );
        if (
          searchId !== latestSearchId.current
        ) {
          return;
        }
        if (!isFranchise) SEARCH_CACHE.set(cacheKey, results);
        setSearchResults(results);
        setHasSearched(true);
        setSearchError(null);
        trackCompletedSearch(
          cacheKey,
          categoryId
        );
      } catch (error) {
        if (
          searchId !== latestSearchId.current
        ) {
          return;
        }
        if (__DEV__) {
          console.log(
            `${categoryName} search failed:`,
            error
          );
        }
        const unavailableMessage =
          categoryId === 'games'
            ? 'Video game search is temporarily unavailable. Please try again in a few minutes.'
            : `${categoryName} search is temporarily unavailable. Please try again.`;
        setSearchResults([]);
        setHasSearched(true);
        setSearchError(unavailableMessage);
      } finally {
        if (
          searchId === latestSearchId.current
        ) {
          setIsLoading(false);
        }
      }
    }
    const timeoutId = setTimeout(loadResults, 200);
    return () => clearTimeout(timeoutId);
  }, [
    canSearch,
    categoryName,
    activeCollection?.category,
    activeCollection?.topic,
    activeCollection?.type,
    isMoviePeopleType,
    moviePeopleType,
    activeCollectionOption,
    activeCollection?.collectionOptionId,
    isFranchise,
    trimmedQuery,
  ]);
  useEffect(() => {
    if (isLoading || searchResults.length === 0) {
      fadeAnim.setValue(0);
      return;
    }
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 200,
      useNativeDriver: true,
    }).start();
  }, [fadeAnim, isLoading, searchResults]);
  function refreshSuggestions() {
    if (
      suggestionPool.length <= 5 ||
      isShuffling.current
    ) {
      return;
    }
    const unseenSuggestions =
      suggestionPool.filter(
        (suggestion) =>
          !seenSuggestionIds.includes(
            suggestion.id
          )
      );
    const shouldResetSeen =
      unseenSuggestions.length < 5;
    const refreshedSeenSuggestionIds =
      shouldResetSeen
        ? popularSuggestions.map(
            (suggestion) => suggestion.id
          )
        : seenSuggestionIds;
    const refreshedUnseenSuggestions =
      suggestionPool.filter(
        (suggestion) =>
          !refreshedSeenSuggestionIds.includes(
            suggestion.id
          )
      );
    const currentSuggestionIds =
      new Set(
        popularSuggestions.map(
          (suggestion) => suggestion.id
        )
      );
    const source =
      refreshedUnseenSuggestions.length >= 5
        ? refreshedUnseenSuggestions
        : suggestionPool.filter(
            (suggestion) =>
              !currentSuggestionIds.has(
                suggestion.id
              )
          );
    const shuffled = [...source];
    for (
      let index = shuffled.length - 1;
      index > 0;
      index -= 1
    ) {
      const randomIndex = Math.floor(
        Math.random() * (index + 1)
      );
      [
        shuffled[index],
        shuffled[randomIndex],
      ] = [
        shuffled[randomIndex],
        shuffled[index],
      ];
    }
    isShuffling.current = true;
    shuffleRotation.setValue(0);
    Animated.timing(shuffleRotation, {
      toValue: 1,
      duration: 290,
      useNativeDriver: true,
    }).start();
    Animated.parallel([
      Animated.timing(
        suggestionsOpacity,
        {
          toValue: 0,
          duration: 120,
          useNativeDriver: true,
        }
      ),
      Animated.timing(
        suggestionsTranslateY,
        {
          toValue: -6,
          duration: 120,
          useNativeDriver: true,
        }
      ),
    ]).start(() => {
      const nextSuggestions =
        shuffled.slice(0, 5);
      setPopularSuggestions(
        nextSuggestions
      );
      setSeenSuggestionIds((current) => {
        const baseSeenIds =
          shouldResetSeen
            ? popularSuggestions.map(
                (suggestion) =>
                  suggestion.id
              )
            : current;
        return [
          ...new Set([
            ...baseSeenIds,
            ...nextSuggestions.map(
              (suggestion) =>
                suggestion.id
            ),
          ]),
        ];
      });
      suggestionsTranslateY.setValue(6);
      Animated.parallel([
        Animated.timing(
          suggestionsOpacity,
          {
            toValue: 1,
            duration: 170,
            useNativeDriver: true,
          }
        ),
        Animated.timing(
          suggestionsTranslateY,
          {
            toValue: 0,
            duration: 170,
            useNativeDriver: true,
          }
        ),
      ]).start(() => {
        isShuffling.current = false;
      });
    });
  }
function chooseSuggestion(
  suggestion: Top3Item
) {
  setSearchQuery(
    suggestion.title
  );
}
  async function selectItem(
    item: Top3Item,
    source: SearchSource = 'search'
  ) {
    if (isSavingFirstItemRef.current) return;
    if (isFranchise && verifyFranchiseMovie(item, activeCollectionOption) !== 'match') {
      Alert.alert('Movie unavailable', 'Choose a movie from the selected franchise.');
      return;
    }
    const selectedRank = Number(rank);
    if (selectedRank < 1 || selectedRank > 3) {
      return;
    }
    const existingItemRank =
      activeCollection?.items.findIndex(
        (existingItem, index) =>
          existingItem?.id === item.id &&
          index !== selectedRank - 1
      ) ?? -1;
    if (existingItemRank !== -1) {
      setIsDuplicateSelectionVisible(true);
      return;
    }
    stopAllMediaPreviewsFromCoordinator();
    if (isOnboardingSearch) {
      setOnboardingItemAtRank(
        selectedRank,
        item
      );
    } else if (currentList?.id.startsWith('pending-list:')) {
      isSavingFirstItemRef.current = true;
      try {
        await saveFirstItemForPendingList(selectedRank, item);
      } catch (error) {
        isSavingFirstItemRef.current = false;
        if (__DEV__) console.log('Failed to save first Top 3 selection:', error);
        Alert.alert(
          'Couldn’t save your first choice',
          'Please check your connection and try again.'
        );
        return;
      }
    } else {
      setCurrentListItemAtRank(
        selectedRank,
        item
      );
    }
    trackAnalyticsEvent(
      'item_added',
      {
        category: activeCollection?.category,
        rank: selectedRank,
        source,
      }
    );
    router.back();
  }
const normalizedRank = Array.isArray(rank)
  ? rank[0]
  : rank;
  const selectedRank = Number(normalizedRank);
  const pageTitle = isFranchise
    ? activeCollection?.title ?? activeCollectionOption?.name ?? categoryName
    : selectedType
    ? activeCollection?.topic &&
      selectedTopic?.id !== 'general'
      ? `${topicName} ${selectedType.name}`
      : selectedType.name
    : isCustomTopic
      ? topicName ?? categoryName
      : activeCollection?.topic &&
          selectedTopic?.id !== 'general'
        ? `${topicName} ${categoryName}`
        : categoryName;
  const pageSubtitle =
    selectedRank >= 1 && selectedRank <= 3
      ? `Choose your #${selectedRank}.`
      : undefined;
  const searchArticle =
    /^[aeiou]/i.test(searchItemName)
      ? 'an'
      : 'a';

  const searchPlaceholder =
    isFranchise ? 'Search franchise movies...' : `Search for ${searchArticle} ${searchItemName}...`;
  const resultsTitle =
    isFranchise ? 'Movie results' : selectedType
      ? `${selectedType.name} Results`
      : isCustomTopic
        ? `${categoryName} Results`
        : activeCollection?.topic
          ? `${categoryName} • ${topicName} Results`
          : `${categoryName} Results`;
  const shuffleRotationDegrees =
    shuffleRotation.interpolate({
      inputRange: [0, 1],
      outputRange: ['0deg', '180deg'],
    });
  function renderSelectionRow(
    item: Top3Item,
    source: SearchSource
  ) {
    const itemMetadata =
      isMoviePeopleType
        ? item.subtitle ??
          (moviePeopleType === 'directors'
            ? 'Director'
            : 'Actor')
        : getTop3ItemMetadata(
            item,
            activeCollection?.category ?? ''
          ) || (isFranchise ? item.releaseYear : undefined) || 'Details unavailable';
    return (
      <Pressable
        key={`${source}:${item.id}`}
        style={[
          styles.resultRow,
          {
            borderBottomColor: colors.border,
          },
        ]}
        onPress={() => selectItem(item, source)}>
        <View
          style={[
            styles.imageContainer,
            {
              width: artworkRule.width,
              height: artworkRule.height,
            },
          ]}>
          <ArtworkThumbnail
            imageUrl={item.imageUrl}
            category={activeCollection?.category}
            placeholderIcon={placeholderIcon}
            width={artworkRule.width}
            height={artworkRule.height}
            borderRadius={8}
            placeholderBackgroundColor={colors.skeletonSubtle}
          />
        </View>
        <View style={styles.resultDetails}>
          <AppText
            variant="selectionTitle"
            emphasis="semibold">
            {item.title}
          </AppText>
          <AppText
            variant="bodyLarge"
            tone="tertiary"
            style={styles.metadata}>
            {itemMetadata}
          </AppText>
        </View>
        {activeCollection?.category && !isMoviePeopleType ? (
          <MediaPreviewItemButton
            item={item}
            category={activeCollection.category}
            style={[
              styles.previewButton,
              {
                backgroundColor:
                  colors.secondarySurface,
              },
            ]}
            onBeforePress={Keyboard.dismiss}
            checkTrailerAvailability={false}
          />
        ) : null}
      </Pressable>
    );
  }
  return (
    <TouchableWithoutFeedback
      onPress={Keyboard.dismiss}
      accessible={false}>
      <SafeAreaView
        style={[
          styles.container,
          {
            backgroundColor: colors.background,
          },
        ]}
        edges={['left', 'right', 'bottom']}>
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
          stickySearchHeaderStyle,
        ]}>
        <ScreenHeader
          showBackButton
          overlay
          featheredBackdrop
          androidStatusBarGlass
        />
      </Reanimated.View>
      <Reanimated.ScrollView
        ref={scrollViewRef}
        style={styles.scrollView}
        contentContainerStyle={[
          styles.scrollContent,
          {
            // SafeArea top padding is removed for both platforms. Preserve
            // exactly where PageHeader and search tabs originally started.
            paddingTop: SCREEN_HEADER_HEIGHT + insets.top,
          },
        ]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
        onScroll={onStickySearchScroll}
        scrollEventThrottle={16}>
      <PageHeader
        title={`${selectedCategory?.icon ?? '⭐'} ${formatCollectionDisplayTitle(pageTitle)}`}
        subtitle={pageSubtitle}
      />
      {!isOnboardingSearch ? (
        <View
          style={[
            styles.segmentedContainer,
            {
              backgroundColor: colors.background,
            },
          ]}>
          <SegmentedControl<SearchSource>
            value={activeSource}
            options={[
              {
                value: 'search',
                label: 'Search',
                accessibilityLabel:
                  `Search for ${categoryName}`,
              },
              {
                value: 'saved',
                label: 'Saved',
                count:
                  isLoadingSavedItems || isSavedRoleLoading || hasSavedRoleError || isSavedEligibilityLoading
                    ? undefined
                    : savedCategoryItems.length,
                accessibilityLabel:
                  `Choose from saved ${savedSelectionName}`,
              },
            ]}
            onChange={(nextSource) => {
              if (nextSource === 'saved') {
                Keyboard.dismiss();
              }
              setActiveSource(nextSource);
              // The native scroll handler restores the header at offset zero.
              scrollViewRef.current?.scrollTo({ y: 0, animated: false });
            }}
          />
        </View>
      ) : (
        <View style={styles.onboardingSearchSpacing} />
      )}
      <View
        style={[
          styles.content,
          {
            backgroundColor: colors.background,
          },
        ]}>
        {isOnboardingSearch || activeSource === 'search' ? (
          <>
            <View style={styles.searchInputWrapper}>
              <SearchInput
                borderless
                placeholder={searchPlaceholder}
                value={searchQuery}
                onChangeText={setSearchQuery}
                autoCapitalize="words"
                accessibilityLabel={searchPlaceholder}
                onClear={() => {
                  setSearchResults([]);
                  setHasSearched(false);
                  setSearchError(null);
                }}
              />
            </View>
            {!canSearch && !isFranchise ? (
              <AppText
                variant="subtitle"
                tone="tertiary"
                style={styles.searchHelper}>
                Type at least {MINIMUM_SEARCH_LENGTH}{' '}
                characters to search.
              </AppText>
            ) : null}
            {isFranchise && !canSearch ? (
              <View style={styles.resultsContent}>
                <AppText variant="sectionTitle" style={styles.sectionTitle}>All franchise movies</AppText>
                {isLoadingSuggestions ? (
                  Array.from({ length: 5 }, (_, index) => (
                    <SearchResultSkeleton key={index} artworkWidth={artworkRule.width} artworkHeight={artworkRule.height} />
                  ))
                ) : filterFranchiseMovies(suggestionPool, activeCollectionOption).length > 0 ? (
                  filterFranchiseMovies(suggestionPool, activeCollectionOption).map(item => renderSelectionRow(item, 'search'))
                ) : (
                  <AppText variant="bodyLarge" tone="tertiary">Movie catalogue unavailable. Try searching or reopen this screen.</AppText>
                )}
              </View>
            ) : null}
            {!isFranchise && !hasSearched &&
            !canSearch &&
            suggestions.length > 0 ? (
              <View style={styles.suggestionsSection}>
                <View style={styles.suggestionsHeader}>
                  <AppText
                    variant="selectionTitle"
                    emphasis="semibold">
                    Suggestions
                  </AppText>
                  {suggestionPool.length > 5 ? (
                    <Pressable
                      style={({ pressed }) => [
                        styles.shuffleButton,
                        {
                          backgroundColor:
                            colors.secondarySurface,
                        },
                        pressed &&
                          styles.shuffleButtonPressed,
                      ]}
                      onPress={refreshSuggestions}
                      hitSlop={8}
                      accessibilityRole="button"
                      accessibilityLabel="Shuffle suggestions">
                      <Animated.View
                        style={{
                          transform: [
                            {
                              rotate:
                                shuffleRotationDegrees,
                            },
                          ],
                        }}>
                        <Ionicons
                          name="shuffle"
                          size={16}
                          color={colors.accent}
                        />
                      </Animated.View>
                      <AppText
                        variant="label"
                        tone="accent">
                        Shuffle
                      </AppText>
                    </Pressable>
                  ) : null}
                </View>
                <Animated.View
                  style={{
                    opacity: suggestionsOpacity,
                    transform: [
                      {
                        translateY:
                          suggestionsTranslateY,
                      },
                    ],
                  }}>
                  <View style={styles.suggestionList}>
                    {suggestions.map(
                      (suggestion) => (
                        <Chip
                          borderless
                          key={suggestion.id}
                          label={suggestion.title}
                          onPress={() =>
                            chooseSuggestion(
                              suggestion
                            )
                          }
                        />
                      )
                    )}
                  </View>
                </Animated.View>
              </View>
            ) : null}
            {isLoading ? (
              <>
                <AppText
                  variant="sectionTitle"
                  style={styles.sectionTitle}>
                  {resultsTitle}
                </AppText>
                <View style={styles.resultsContent}>
                  {Array.from(
                    { length: 5 },
                    (_, index) => (
                      <SearchResultSkeleton
                        key={index}
                        artworkWidth={artworkRule.width}
                        artworkHeight={artworkRule.height}
                      />
                    )
                  )}
                </View>
              </>
            ) : !hasSearched ? (
              <View style={styles.emptySpace} />
            ) : searchError ? (
              <View style={styles.messageContainer}>
                <Ionicons
                  name="cloud-offline-outline"
                  size={42}
                  color={colors.tertiaryText}
                  style={styles.messageErrorIcon}
                />
                <AppText
                  variant="sectionTitle"
                  emphasis="semibold"
                  style={styles.messageTitle}>
                  Search unavailable
                </AppText>
                <AppText
                  variant="bodyLarge"
                  tone="tertiary"
                  style={styles.messageText}>
                  {searchError}
                </AppText>
              </View>
            ) : visibleSearchResults.length === 0 ? (
              <View
                style={[
                  styles.messageContainer,
                  musicianRole && styles.musicianMessageContainer,
                ]}>
                <Text style={styles.messageIcon}>
                  {searchIcon}
                </Text>
                <AppText
                  variant="sectionTitle"
                  emphasis="semibold"
                  style={styles.messageTitle}>
                  {isFranchise ? 'No matching movies in this franchise' : `No ${searchItemName} results found`}
                </AppText>
                <AppText
                  variant="bodyLarge"
                  tone="tertiary"
                  style={styles.messageText}>
                  {musicianRole
                    ? "Can't find the musician you're looking for?"
                    : isFranchise ? 'Try another movie title or clear your search to browse the catalogue.' : 'Try another title or a broader search.'}
                </AppText>
                {musicianRole ? (
                  <AuthProviderButton
                    title={suggestMusicianLabel}
                    variant="secondary"
                    style={{ marginTop: 20, width: 'auto', alignSelf: 'center', borderWidth: 0 }}
                    onPress={() => {
                      Keyboard.dismiss();
                      setIsSuggestMusicianVisible(true);
                    }}
                  />
                ) : null}
              </View>
            ) : (
              <>
                <AppText
                  variant="sectionTitle"
                  style={styles.sectionTitle}>
                  {resultsTitle}
                </AppText>
                <Animated.View
                  style={[
                    styles.resultsContainer,
                    {
                      opacity: fadeAnim,
                      transform: [
                        {
                          translateY:
                            fadeAnim.interpolate({
                              inputRange: [0, 1],
                              outputRange: [6, 0],
                            }),
                        },
                      ],
                    },
                  ]}>
                  <View style={styles.resultsContent}>
                    {visibleSearchResults.map((item) =>
                      renderSelectionRow(
                        item,
                        'search'
                      )
                    )}
                    {musicianRole ? (
                      <AuthProviderButton
                        title={suggestMusicianLabel}
                        variant="secondary"
                        style={{ marginTop: 20, width: 'auto', alignSelf: 'center', borderWidth: 0 }}
                        onPress={() => {
                          Keyboard.dismiss();
                          setIsSuggestMusicianVisible(true);
                        }}
                      />
                    ) : null}
                  </View>
                </Animated.View>
              </>
            )}
          </>
        ) : isLoadingSavedItems || isSavedRoleLoading || isSavedEligibilityLoading ? (
          <View style={styles.resultsContent}>
            {Array.from(
              { length: 5 },
              (_, index) => (
                <SearchResultSkeleton
                  key={index}
                  artworkWidth={artworkRule.width}
                  artworkHeight={artworkRule.height}
                />
              )
            )}
          </View>
        ) : hasSavedItemsLoadError &&
          savedItems.length === 0 ? (
          <View style={styles.messageContainer}>
            <Ionicons
              name="cloud-offline-outline"
              size={42}
              color={colors.tertiaryText}
              style={styles.messageErrorIcon}
            />
            <AppText
              variant="sectionTitle"
              emphasis="semibold"
              style={styles.messageTitle}>
              Couldn’t load Saved
            </AppText>
            <AppText
              variant="bodyLarge"
              tone="tertiary"
              style={styles.messageText}>
              Check your connection and try again.
            </AppText>
            <PrimaryButton
              title="Try Again"
              onPress={retrySavedItemsLoad}
              style={styles.retryButton}
            />
          </View>
        ) : hasSavedRoleError ? (
          <View style={styles.messageContainer}>
            <Ionicons
              name="cloud-offline-outline"
              size={42}
              color={colors.tertiaryText}
              style={styles.messageErrorIcon}
            />
            <AppText
              variant="sectionTitle"
              emphasis="semibold"
              style={styles.messageTitle}>
              Couldn’t load saved musicians
            </AppText>
            <AppText
              variant="bodyLarge"
              tone="tertiary"
              style={styles.messageText}>
              Check your connection and try again.
            </AppText>
            <PrimaryButton
              title="Try Again"
              onPress={() => setSavedRoleRetry((value) => value + 1)}
              style={styles.retryButton}
            />
          </View>
        ) : savedCategoryItems.length === 0 ? (
          <View style={styles.messageContainer}>
            <Ionicons
              name="bookmark-outline"
              size={42}
              color={colors.tertiaryText}
              style={styles.messageErrorIcon}
            />
            <AppText
              variant="sectionTitle"
              emphasis="semibold"
              style={styles.messageTitle}>
              {savedItems.length === 0
                ? 'Nothing saved yet'
                : savedNeedsEligibility ? `No verified saved ${savedSelectionName}` : `No saved ${savedSelectionName}`}
            </AppText>
            <AppText
              variant="bodyLarge"
              tone="tertiary"
              style={styles.messageText}>
              {savedItems.length === 0
                ? `Save some ${categoryName} from Top 3 lists and they’ll appear here.`
                : savedNeedsEligibility ? `No saved items could be verified for this list. You can still use Search.` : `You haven’t saved any ${categoryName} yet.`}
            </AppText>
          </View>
        ) : (
          <>
            <AppText
              variant="sectionTitle"
              style={styles.sectionTitle}>
              Saved {savedSelectionName}
            </AppText>
            {savedEligibility?.key === savedEligibilityKey &&
              savedEligibility.unknownCount > 0 && savedNeedsEligibility ? (
                <AppText variant="bodyLarge" tone="tertiary">
                  Some saved items could not be verified for this list.
                </AppText>
              ) : null}
            <View style={styles.resultsContent}>
              {savedCategoryItems.map((savedItem) =>
                renderSelectionRow(
                  savedItem.item,
                  'saved'
                )
              )}
            </View>
          </>
        )}
      </View>
      </Reanimated.ScrollView>
      {musicianRole ? (
        <SuggestMusicianSheet
          visible={isSuggestMusicianVisible}
          role={musicianRole}
          initialName={searchQuery}
          onClose={() => setIsSuggestMusicianVisible(false)}
          onSubmit={async (name, knownFor) => {
            await submitMusicianSuggestion({
              name,
              role: musicianRole,
              knownFor,
            });
          }}
        />
      ) : null}
      <ActionSheet
        visible={isDuplicateSelectionVisible}
        title="Already in your Top 3"
        message="Choose a different item."
        actions={[
          {
            label: 'OK',
            onPress: () => {
              setIsDuplicateSelectionVisible(false);
            },
          },
        ]}
        onClose={() => {
          setIsDuplicateSelectionVisible(false);
        }}
      />
      </SafeAreaView>
    </TouchableWithoutFeedback>
  );
}
const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingTop: SCREEN_HEADER_HEIGHT,
    paddingBottom: 36,
  },
  segmentedContainer: {
    paddingHorizontal: 20,
    paddingTop: 0,
    paddingBottom: 20,
  },
  onboardingSearchSpacing: {
    height: 20,
  },
  content: {
    flexGrow: 1,
    paddingHorizontal: 20,
  },
  searchInputWrapper: {
    marginBottom: 24,
  },
  searchHelper: {
    marginTop: -14,
    marginBottom: 20,
  },
  suggestionsSection: {
    marginTop: 4,
  },
  suggestionList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  sectionTitle: {
    marginBottom: 16,
  },
  resultsContainer: {
    width: '100%',
  },
  emptySpace: {
    flexGrow: 1,
  },
  messageContainer: {
    minHeight: 220,
    alignItems: 'center',
    justifyContent: 'flex-start',
    paddingTop: 48,
    paddingHorizontal: 24,
  },
  musicianMessageContainer: {
    paddingHorizontal: 0,
  },
  messageIcon: {
    fontSize: 42,
    marginBottom: 12,
  },
  messageErrorIcon: {
    marginBottom: 12,
  },
  messageTitle: {
    marginBottom: 6,
    textAlign: 'center',
  },
  messageText: {
    textAlign: 'center',
    marginTop: 10,
  },
  retryButton: {
    alignSelf: 'stretch',
    marginTop: 20,
  },
  resultsContent: {
    paddingBottom: 24,
  },
  resultRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  imageContainer: {
    position: 'relative',
    width: 64,
    height: 96,
  },
  previewButton: {
    flexShrink: 0,
    width: 36,
    height: 36,
    marginLeft: 12,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  resultDetails: {
    flex: 1,
    marginLeft: 16,
  },
  metadata: {
    marginTop: 6,
  },
  shuffleButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
  },
  shuffleButtonPressed: {
    opacity: 0.65,
  },
  suggestionsHeader: {
  flexDirection: 'row',
  alignItems: 'center',
  justifyContent: 'space-between',
  marginBottom: 12,
},
});
