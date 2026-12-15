/** Cloud-managed membership shared by franchise search, suggestions and Saved.
 * Pure functions: no network calls, cached decisions, or inferred title matches.
 * The database remains authoritative for collection writes.
 */
export type MovieFranchiseOption = {
  categoryId: string;
  kind: string;
  providerKey?: string;
  providerMode?: string;
  providerConfig: Record<string, unknown>;
};

export type MovieFranchiseEligibility = 'match' | 'no-match' | 'unknown';

/** Reserve movies-franchise-* IDs so a missing option cannot enable general search. */
export function isMovieFranchiseSelection(
  optionId?: string,
  option?: MovieFranchiseOption
): boolean {
  return option?.kind === 'franchise' ||
    Boolean(optionId?.trim().toLowerCase().startsWith('movies-franchise-'));
}

/** Undefined means missing or invalid configuration, not unrestricted search. */
export function getAllowedFranchiseMovieIds(
  option?: MovieFranchiseOption
): number[] | undefined {
  if (option?.kind !== 'franchise' || option.categoryId !== 'movies' ||
      option.providerKey !== 'tmdb' || option.providerMode !== 'franchise') {
    return undefined;
  }
  const ids = option.providerConfig?.allowedMovieIds;
  if (!Array.isArray(ids) || ids.length === 0) return undefined;
  if (!ids.every((id): id is number =>
    typeof id === 'number' && Number.isSafeInteger(id) && id > 0)) {
    return undefined;
  }
  return [...new Set(ids)];
}

/** Only canonical TMDB movie identifiers are accepted by the SQL trigger. */
export function getFranchiseMovieId(item: { id: string }): number | undefined {
  const match = /^movie-([1-9][0-9]{0,15})$/.exec(item.id);
  if (!match) return undefined;
  const id = Number(match[1]);
  return Number.isSafeInteger(id) && id > 0 ? id : undefined;
}

export function verifyFranchiseMovie(
  item: { id: string },
  option?: MovieFranchiseOption
): MovieFranchiseEligibility {
  const allowed = getAllowedFranchiseMovieIds(option);
  if (!allowed) return 'unknown';
  const id = getFranchiseMovieId(item);
  return id !== undefined && allowed.includes(id) ? 'match' : 'no-match';
}

/** Preserve input order and metadata, reject unknown membership and duplicates. */
export function filterFranchiseMovies<T extends { id: string }>(
  items: readonly T[],
  option?: MovieFranchiseOption
): T[] {
  const allowed = new Set(getAllowedFranchiseMovieIds(option) ?? []);
  const seen = new Set<number>();
  return items.filter(item => {
    const id = getFranchiseMovieId(item);
    if (id === undefined || !allowed.has(id) || seen.has(id)) return false;
    seen.add(id);
    return true;
  });
}
