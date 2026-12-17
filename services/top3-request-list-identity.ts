import { matchesFranchiseCollectionIdentity } from '@/services/movie-franchise-eligibility';

type RequestListIdentity = {
  category: string;
  collectionOptionId?: string | null;
  type?: string | null;
  topic?: string | null;
};

/** Match the actual list, never infer a franchise from a legacy topic label. */
export function matchesTop3RequestListIdentity(
  list: RequestListIdentity,
  input: RequestListIdentity
): boolean {
  const norm = (s?: string | null) => (s ?? '').trim().toLowerCase();
  if (norm(list.category) !== norm(input.category)) return false;
  const franchiseMatch = matchesFranchiseCollectionIdentity(
    list.collectionOptionId, input.collectionOptionId
  );
  if (franchiseMatch !== undefined) return franchiseMatch;
  return input.collectionOptionId
    ? norm(list.collectionOptionId) === norm(input.collectionOptionId)
    : norm(list.type) === norm(input.type) && norm(list.topic) === norm(input.topic);
}
