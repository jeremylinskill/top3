import { supabase } from '@/lib/supabase';
import { franchiseAdminProblem, parseFranchiseAdminDefinition, toFranchiseAdminMovie, type FranchiseAdminDefinition } from '@/services/movie-franchise-admin-model';

export async function getAdminMovieFranchise(id: string): Promise<FranchiseAdminDefinition> {
  const { data, error } = await supabase.rpc('admin_get_movie_franchise', { p_id: id });
  if (error) throw new Error(error.message);
  const result = parseFranchiseAdminDefinition(data);
  if (result.id !== id) throw new Error('Unexpected franchise identifier.');
  return result;
}

export async function saveAdminMovieFranchise(definition: FranchiseAdminDefinition): Promise<FranchiseAdminDefinition> {
  const problem = franchiseAdminProblem(definition);
  if (problem) throw new Error(problem);
  const { data, error } = await supabase.rpc('admin_save_movie_franchise', {
    p_id: definition.id, p_expected_version: definition.version,
    p_name: definition.name.trim(), p_description: definition.description.trim(),
    p_movies: definition.movies.map(toFranchiseAdminMovie), p_active: definition.active,
  });
  if (error) throw new Error(error.message);
  const result = parseFranchiseAdminDefinition(data);
  if (result.id !== definition.id || result.active !== definition.active) throw new Error('Franchise save was not confirmed. Reload before retrying.');
  return result;
}
