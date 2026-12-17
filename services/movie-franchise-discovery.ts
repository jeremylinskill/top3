/** Franchise drill-downs use canonical option identity, not display names. */
type CollectionIdentity = { category?: string; collectionOptionId?: string };
const normalize = (value?: string) => value?.trim().toLowerCase() ?? '';

export function getDiscoveryFranchiseId(collection: CollectionIdentity): string | undefined {
  const id = normalize(collection.collectionOptionId);
  return normalize(collection.category) === 'movies' && /^movies-franchise-[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id)
    ? id : undefined;
}

export function getDiscoveryTopicKey(collection: CollectionIdentity, topic: string): string {
  const category = normalize(collection.category);
  const id = getDiscoveryFranchiseId(collection);
  return id ? `${category}:franchise:${id}` : `${category}:${normalize(topic)}`;
}

export function matchesDiscoveryFranchise(collection: CollectionIdentity, requestedId?: string): boolean {
  const id = getDiscoveryFranchiseId(collection);
  return requestedId ? id === normalize(requestedId) : !id;
}

export function getDiscoveryFranchiseParams(collection: CollectionIdentity): { collectionOptionId?: string; type?: string; collectionScope?: string } {
  const id = getDiscoveryFranchiseId(collection);
  return id ? { collectionOptionId: id, type: 'Franchise', collectionScope: 'specific' } : {};
}
