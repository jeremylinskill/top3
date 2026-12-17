/** Search a verified catalogue locally, without truncating the membership list. */
function normalize(value: string): string {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

export function searchFranchiseCatalogue<T extends {
  title: string;
  releaseYear?: string;
}>(catalogue: readonly T[], query: string): T[] {
  const normalized = normalize(query);
  if (!normalized) return [];
  const terms = normalized.split(' ');
  return catalogue.map((item, index) => {
    const title = normalize(item.title);
    const words = `${title} ${normalize(item.releaseYear ?? '')}`.trim().split(' ');
    const score = title === normalized ? 4
      : title.startsWith(normalized) ? 3
      : title.includes(normalized) ? 2
      : terms.every(term => words.some(word => word.startsWith(term))) ? 1 : 0;
    return { item, index, score };
  }).filter(result => result.score > 0)
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .map(result => result.item);
}
