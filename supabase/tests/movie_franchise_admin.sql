-- Disposable minimal PostgreSQL test database ONLY (not a Supabase project).
-- Uses a simulated auth.uid() and profiles table. All fixtures roll back.
BEGIN;
CREATE SCHEMA auth;
CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$
  SELECT nullif(current_setting('test.franchise_uid', true), '')::uuid
$$;
CREATE TABLE public.profiles (id uuid PRIMARY KEY, is_admin boolean NOT NULL);
INSERT INTO public.profiles VALUES
 ('00000000-0000-0000-0000-000000000001', true),
 ('00000000-0000-0000-0000-000000000002', false);

DO $test$
DECLARE
  v_id text := 'movies-franchise-test-admin';
  v_movies jsonb := '[{"id":"movie-101","title":"One"},{"id":"movie-102","title":"Two"},{"id":"movie-103","title":"Three"}]';
  v_four jsonb;
  v_result jsonb;
  v_version text;
BEGIN
  IF has_function_privilege('anon', 'public.admin_save_movie_franchise(text,text,text,text,jsonb,boolean)', 'EXECUTE')
    OR NOT has_function_privilege('authenticated', 'public.admin_save_movie_franchise(text,text,text,text,jsonb,boolean)', 'EXECUTE') THEN
    RAISE EXCEPTION 'Incorrect RPC grants';
  END IF;
  PERFORM set_config('test.franchise_uid', '00000000-0000-0000-0000-000000000002', true);
  BEGIN
    PERFORM public.admin_save_movie_franchise(v_id, null, 'Test', '', v_movies, false);
    RAISE EXCEPTION 'Non-admin save unexpectedly succeeded';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
  BEGIN
    PERFORM public.admin_get_movie_franchise(v_id);
    RAISE EXCEPTION 'Non-admin read unexpectedly succeeded';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
  PERFORM set_config('test.franchise_uid', '00000000-0000-0000-0000-000000000001', true);
  v_result := public.admin_save_movie_franchise(v_id, null, 'Test', '', v_movies, false);
  v_version := v_result->>'version';
  IF v_result->>'active' IS DISTINCT FROM 'false' OR v_version IS NULL
    OR jsonb_array_length(v_result->'movies') <> 3 THEN RAISE EXCEPTION 'Invalid new franchise'; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.collection_options WHERE id = v_id AND slug = 'test-admin'
    AND provider_config->'allowedMovieIds' = '[101,102,103]'::jsonb) THEN RAISE EXCEPTION 'Membership mismatch'; END IF;
  v_four := v_movies || '[{"id":"movie-104","title":"Four"}]'::jsonb;
  v_result := public.admin_save_movie_franchise(v_id, v_version, 'Test', 'Description', v_four, true);
  IF v_result->>'active' IS DISTINCT FROM 'true' OR jsonb_array_length(v_result->'movies') <> 4
    OR v_result->>'version' IS NOT DISTINCT FROM v_version THEN RAISE EXCEPTION 'Append or activation failed'; END IF;
  BEGIN
    PERFORM public.admin_save_movie_franchise(v_id, v_version, 'Test', '', v_four, true);
    RAISE EXCEPTION 'Stale editor accepted';
  EXCEPTION WHEN raise_exception THEN
    IF SQLERRM <> 'Franchise changed; reload before saving' THEN RAISE; END IF;
  END;
  v_version := v_result->>'version';
  BEGIN
    PERFORM public.admin_save_movie_franchise(v_id, v_version, 'Test', '', v_movies, true);
    RAISE EXCEPTION 'Membership removal accepted';
  EXCEPTION WHEN raise_exception THEN
    IF SQLERRM <> 'Removing franchise members is not supported; existing rankings must remain valid' THEN RAISE; END IF;
  END;
  BEGIN
    PERFORM public.admin_save_movie_franchise(v_id, v_version, 'Test', '', v_four || (v_movies->0), true);
    RAISE EXCEPTION 'Duplicate accepted';
  EXCEPTION WHEN raise_exception THEN
    IF SQLERRM <> 'Duplicate movie in franchise catalogue' THEN RAISE; END IF;
  END;
  v_result := public.admin_save_movie_franchise(v_id, v_version, 'Test', 'Description', v_four, false);
  IF v_result->>'active' IS DISTINCT FROM 'false' OR jsonb_array_length(v_result->'movies') <> 4 THEN
    RAISE EXCEPTION 'Deactivation lost membership'; END IF;
END;
$test$;
ROLLBACK;
