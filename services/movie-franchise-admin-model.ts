/** The admin RPC accepts only these fields, not the full Top3Item payload. */
export type FranchiseAdminMovie = { id: string; title: string; releaseYear?: string; imageUrl?: string; genres?: string[]; rating?: number };
export type FranchiseAdminDefinition = {
  id: string; name: string; description: string; active: boolean;
  version: string | null; movies: FranchiseAdminMovie[];
};
export function franchiseAdminId(name: string): string {
  return `movies-franchise-${name.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 83).replace(/-+$/, '')}`;
}
export function toFranchiseAdminMovie(value: unknown): FranchiseAdminMovie | undefined {
  if (!value || typeof value !== 'object') return undefined;
  const m = value as Record<string, unknown>;
  if (typeof m.id !== 'string' || !/^movie-[1-9][0-9]{0,8}$/.test(m.id) ||
      typeof m.title !== 'string' || !m.title.trim() || m.title.trim().length > 180) return undefined;
  const genres = Array.isArray(m.genres) && m.genres.length >= 1 && m.genres.length <= 20 &&
    m.genres.every(g => typeof g === 'string' && g.trim().length > 0 && g.length <= 100)
    ? [...new Set(m.genres.map((g: string) => g.trim()))] : undefined;
  return { id: m.id, title: m.title.trim(),
    ...(genres ? { genres } : {}),
    ...(typeof m.rating === 'number' && Number.isFinite(m.rating) && m.rating >= 0 && m.rating <= 10 ? { rating: m.rating } : {}),
    ...(typeof m.releaseYear === 'string' && /^[0-9]{4}$/.test(m.releaseYear) ? { releaseYear: m.releaseYear } : {}),
    ...(typeof m.imageUrl === 'string' && m.imageUrl.length <= 512 && /^https:\/\/image\.tmdb\.org\/t\/p\//.test(m.imageUrl) ? { imageUrl: m.imageUrl } : {}) };
}
export function franchiseAdminProblem(d: FranchiseAdminDefinition): string | undefined {
  if (!/^movies-franchise-[a-z0-9]+(-[a-z0-9]+)*$/.test(d.id) || d.id.length > 100) return 'Enter a valid franchise name and identifier.';
  if (!d.name.trim() || d.name.trim().length > 100) return 'Enter a name of 1–100 characters.';
  if (d.description.trim().length > 300) return 'Keep the description under 300 characters.';
  if (d.movies.length < 3 || d.movies.length > 500) return 'Select 3–500 movies.';
  if (d.movies.some(m => !toFranchiseAdminMovie(m)) || new Set(d.movies.map(m => m.id)).size !== d.movies.length) return 'Select distinct TMDB movies.';
  if (!d.version && d.active) return 'Save the new franchise inactive before activating it.';
}
export function parseFranchiseAdminDefinition(value: unknown): FranchiseAdminDefinition {
  if (!value || typeof value !== 'object') throw new Error('Invalid franchise response.');
  const d = value as Record<string, unknown>;
  if (typeof d.id !== 'string' || typeof d.name !== 'string' || typeof d.description !== 'string' ||
      typeof d.active !== 'boolean' || typeof d.version !== 'string' || !d.version || !Array.isArray(d.movies)) throw new Error('Invalid franchise response.');
  const movies = d.movies.map(toFranchiseAdminMovie);
  if (movies.some(m => !m)) throw new Error('Franchise catalogue contains an invalid movie.');
  const definition = { id: d.id, name: d.name, description: d.description, active: d.active, version: d.version, movies: movies as FranchiseAdminMovie[] };
  const problem = franchiseAdminProblem(definition);
  if (problem) throw new Error(problem);
  return definition;
}
