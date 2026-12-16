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
  v_id text := 'movies-franchise-metadata-test';
  v_movies jsonb := '[{"id":"movie-101","title":"One","releaseYear":"2000"},{"id":"movie-102","title":"Two"},{"id":"movie-103","title":"Three"}]';
  v_enriched jsonb;
  v_result jsonb;
  v_version text;
BEGIN
  PERFORM set_config('test.franchise_uid', '00000000-0000-0000-0000-000000000001', true);
  v_enriched := jsonb_set(v_movies, '{0}', (v_movies->0) || '{"genres":["Action","Science Fiction"],"rating":7.5}'::jsonb);
  v_result := public.admin_save_movie_franchise(v_id, null, 'Test', '', v_enriched, false);
  IF v_result->'movies'->0->'genres' IS DISTINCT FROM '["Action","Science Fiction"]'::jsonb
    OR v_result->'movies'->0->'rating' IS DISTINCT FROM '7.5'::jsonb
    OR v_result->'movies'->0->>'subtitle' IS DISTINCT FROM '2000' THEN
    RAISE EXCEPTION 'Enriched metadata missing after save';
  END IF;
  v_result := public.admin_save_movie_franchise(v_id, v_result->>'version', 'Test', '', v_movies, true);
  IF v_result->'movies'->0->'genres' IS DISTINCT FROM '["Action","Science Fiction"]'::jsonb
    OR v_result->'movies'->0->'rating' IS DISTINCT FROM '7.5'::jsonb
    OR v_result->>'active' IS DISTINCT FROM 'true' THEN
    RAISE EXCEPTION 'Legacy save lost metadata or activation';
  END IF;
  v_version := v_result->>'version';
  BEGIN
    PERFORM public.admin_save_movie_franchise(v_id, v_version, 'Test', '', jsonb_set(v_movies, '{0}', (v_movies->0) || '{"genres":"Action"}'::jsonb), true);
    RAISE EXCEPTION 'Invalid genres accepted';
  EXCEPTION WHEN raise_exception THEN
    IF SQLERRM <> 'Invalid movie genres' THEN RAISE; END IF;
  END;
  BEGIN
    PERFORM public.admin_save_movie_franchise(v_id, v_version, 'Test', '', jsonb_set(v_movies, '{0}', (v_movies->0) || '{"rating":11}'::jsonb), true);
    RAISE EXCEPTION 'Invalid rating accepted';
  EXCEPTION WHEN raise_exception THEN
    IF SQLERRM <> 'Invalid movie rating' THEN RAISE; END IF;
  END;
  v_result := public.admin_get_movie_franchise(v_id);
  IF v_result->>'version' IS DISTINCT FROM v_version OR v_result->'movies'->0->'rating' IS DISTINCT FROM '7.5'::jsonb THEN
    RAISE EXCEPTION 'Rejected save changed catalogue';
  END IF;
END;
$test$;
ROLLBACK;
