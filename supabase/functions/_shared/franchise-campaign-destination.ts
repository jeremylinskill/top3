/** Validate a live franchise option against authoritative catalogue configuration. */
export function isAvailableFranchiseCampaignOption(value: unknown): boolean {
  if (!value || typeof value !== 'object') return false;
  const row = value as Record<string, unknown>;
  const config = row.provider_config as Record<string, unknown> | null | undefined;
  const ids = config?.allowedMovieIds;
  return typeof row.id === 'string' && row.id.length <= 100 &&
    /^movies-franchise-[a-z0-9]+(-[a-z0-9]+)*$/.test(row.id) &&
    row.category_id === 'movies' && row.kind === 'franchise' && row.active === true &&
    row.provider_key === 'tmdb' && row.provider_mode === 'franchise' &&
    Array.isArray(ids) && ids.every(id => typeof id === 'number' && Number.isSafeInteger(id) && id > 0) &&
    new Set(ids).size >= 3;
}

export const CAMPAIGN_OPTION_FIELDS = 'id,category_id,kind,active,provider_key,provider_mode,provider_config';
