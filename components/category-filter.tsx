import AppText from '@/components/app-text';
import { SPACING } from '@/constants/spacing';
import { TOP3_CATEGORIES } from '@/constants/top3-categories';
import { useAppColors } from '@/hooks/use-app-colors';
import type { Post } from '@/types/post';
import { Pressable, ScrollView, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';

export type CategoryFilterOption = { id: string; label: string };

export function getPublishedCategoryOptions(posts: readonly Post[]): CategoryFilterOption[] {
  const published = new Set<string>();
  for (const post of posts) {
    const category = post.collection.category?.trim();
    if (category) published.add(category);
  }
  const known = TOP3_CATEGORIES
    .filter(category => published.has(category.id))
    .map(category => ({ id: category.id, label: category.name }));
  const knownIds = new Set<string>(known.map(category => category.id));
  // Show future published category IDs even if not yet in local constants.
  const additional = [...published]
    .filter(id => !knownIds.has(id))
    .sort()
    .map(id => ({
      id,
      label: id.replace(/[-_]/g, ' ').replace(/\b\w/g, letter => letter.toUpperCase()),
    }));
  return [...known, ...additional].sort((a, b) =>
    a.label.localeCompare(b.label, undefined, { sensitivity: 'base' })
  );
}

export function matchesPublishedCategory(post: Post, category: string): boolean {
  return category === 'all' || post.collection.category?.trim() === category;
}

type CategoryFilterProps = {
  categories: readonly CategoryFilterOption[];
  selectedCategory: string;
  onSelectCategory: (category: string) => void;
  style?: StyleProp<ViewStyle>;
};

export default function CategoryFilter({
  categories,
  selectedCategory,
  onSelectCategory,
  style,
}: CategoryFilterProps) {
  const colors = useAppColors();
  if (categories.length === 0) return null;
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={[styles.categoryFilterScroll, style]}
      contentContainerStyle={styles.categoryFilterContent}>
      {[{ id: 'all', label: 'All' }, ...categories].map(category => {
        const selected = selectedCategory === category.id;
        return (
          <Pressable
            key={category.id}
            accessibilityRole="button"
            accessibilityLabel={category.id === 'all'
              ? 'Show all Top 3 lists'
              : `Show ${category.label} Top 3 lists`}
            accessibilityState={{ selected }}
            onPress={() => onSelectCategory(category.id)}
            hitSlop={{ top: 3, bottom: 3 }}
            style={[
              styles.categoryPill,
              {
                backgroundColor: selected ? colors.primary : colors.surface,
              },
            ]}>
            <AppText
              variant="label"
              tone={selected ? 'onPrimary' : 'primary'}
              emphasis="semibold">
              {category.label}
            </AppText>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  categoryFilterScroll: {
    marginHorizontal: -20,
  },
  categoryFilterContent: {
    paddingHorizontal: 20,
    gap: SPACING.sm,
  },
  categoryPill: {
    minHeight: 38,
    paddingHorizontal: 16,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
