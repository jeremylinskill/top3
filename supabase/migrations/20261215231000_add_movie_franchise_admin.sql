-- Development first. Administrator-only franchise catalogue management.
-- No catalogue rows are created or activated by this migration.
BEGIN;
SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '60s';

CREATE FUNCTION public.admin_get_movie_franchise(p_id text)
RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER
SET search_path = ''
AS $fn$
DECLARE
  v_result jsonb;
BEGIN
  IF auth.uid() IS NULL OR NOT EXISTS (
    SELECT 1 FROM public.profiles p WHERE p.id = auth.uid() AND p.is_admin IS TRUE
  ) THEN
    RAISE EXCEPTION 'Administrator access required' USING ERRCODE = '42501';
  END IF;
  SELECT jsonb_build_object(
    'id', c.id, 'name', c.name, 'description', coalesce(c.browse_label, ''),
    'active', c.active, 'version', md5(to_jsonb(c)::text),
    'movies', coalesce((SELECT jsonb_agg(s.item ORDER BY s.display_order, s.id)
      FROM public.collection_option_suggestions s WHERE s.option_id = c.id AND s.active), '[]'::jsonb)
  ) INTO v_result
  FROM public.collection_options c
  WHERE c.id = p_id AND c.category_id = 'movies' AND c.kind = 'franchise';
  IF NOT FOUND THEN RAISE EXCEPTION 'Movie franchise not found'; END IF;
  RETURN v_result;
END;
$fn$;

-- One atomic write for option metadata, membership and catalogue. Existing IDs
-- cannot be removed through this initial editor: published lists must remain valid.
-- Create inactive, then explicitly activate with a current editor version.
CREATE FUNCTION public.admin_save_movie_franchise(
  p_id text, p_expected_version text, p_name text, p_description text,
  p_movies jsonb, p_active boolean
)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = ''
AS $fn$
DECLARE
  v_existing public.collection_options%ROWTYPE;
  v_exists boolean;
  v_movie jsonb;
  v_item jsonb;
  v_movie_id text;
  v_title text;
  v_year text;
  v_image text;
  v_ids jsonb := '[]'::jsonb;
  v_items jsonb := '[]'::jsonb;
  v_config jsonb;
  v_position integer := 0;
BEGIN
  IF auth.uid() IS NULL OR NOT EXISTS (
    SELECT 1 FROM public.profiles p WHERE p.id = auth.uid() AND p.is_admin IS TRUE
  ) THEN
    RAISE EXCEPTION 'Administrator access required' USING ERRCODE = '42501';
  END IF;
  IF p_id IS NULL OR p_id !~ '^movies-franchise-[a-z0-9]+(-[a-z0-9]+)*$'
      OR length(p_id) > 100 OR p_name IS NULL OR length(btrim(p_name)) NOT BETWEEN 1 AND 100
      OR p_description IS NULL OR length(btrim(p_description)) > 300 OR p_active IS NULL THEN
    RAISE EXCEPTION 'Invalid franchise identity or metadata';
  END IF;
  IF jsonb_typeof(p_movies) IS DISTINCT FROM 'array' THEN
    RAISE EXCEPTION 'A movie catalogue is required';
  END IF;
  IF jsonb_array_length(p_movies) NOT BETWEEN 3 AND 500 THEN
    RAISE EXCEPTION 'Select between 3 and 500 distinct movies';
  END IF;
  FOR v_movie IN SELECT value FROM jsonb_array_elements(p_movies) LOOP
    IF jsonb_typeof(v_movie) IS DISTINCT FROM 'object'
      OR (v_movie - 'id' - 'title' - 'releaseYear' - 'imageUrl') <> '{}'::jsonb
      OR jsonb_typeof(v_movie->'id') IS DISTINCT FROM 'string'
      OR jsonb_typeof(v_movie->'title') IS DISTINCT FROM 'string' THEN
      RAISE EXCEPTION 'Invalid movie fields';
    END IF;
    v_movie_id := v_movie->>'id';
    v_title := btrim(v_movie->>'title');
    IF v_movie_id !~ '^movie-[1-9][0-9]{0,8}$' OR length(v_title) NOT BETWEEN 1 AND 180 THEN
      RAISE EXCEPTION 'Invalid TMDB movie ID or title';
    END IF;
    IF v_ids @> jsonb_build_array(substring(v_movie_id from 7)::integer) THEN
      RAISE EXCEPTION 'Duplicate movie in franchise catalogue';
    END IF;
    v_item := jsonb_build_object('id', v_movie_id, 'title', v_title);
    IF v_movie ? 'releaseYear' THEN
      v_year := v_movie->>'releaseYear';
      IF jsonb_typeof(v_movie->'releaseYear') IS DISTINCT FROM 'string'
        OR v_year !~ '^[0-9]{4}$' THEN RAISE EXCEPTION 'Invalid release year'; END IF;
      v_item := v_item || jsonb_build_object('releaseYear', v_year, 'subtitle', v_year);
    END IF;
    IF v_movie ? 'imageUrl' THEN
      v_image := v_movie->>'imageUrl';
      IF jsonb_typeof(v_movie->'imageUrl') IS DISTINCT FROM 'string'
        OR length(v_image) > 512 OR v_image !~ '^https://image\.tmdb\.org/t/p/' THEN
        RAISE EXCEPTION 'Invalid TMDB artwork URL';
      END IF;
      v_item := v_item || jsonb_build_object('imageUrl', v_image);
    END IF;
    v_ids := v_ids || jsonb_build_array(substring(v_movie_id from 7)::integer);
    v_items := v_items || jsonb_build_array(v_item);
  END LOOP;

  SELECT * INTO v_existing FROM public.collection_options WHERE id = p_id FOR UPDATE;
  v_exists := FOUND;
  IF v_exists THEN
    IF v_existing.category_id <> 'movies' OR v_existing.kind <> 'franchise' THEN
      RAISE EXCEPTION 'Franchise ID belongs to another collection kind';
    END IF;
    IF p_expected_version IS DISTINCT FROM md5(to_jsonb(v_existing)::text) THEN
      RAISE EXCEPTION 'Franchise changed; reload before saving';
    END IF;
    IF NOT (v_ids @> (v_existing.provider_config->'allowedMovieIds')) THEN
      RAISE EXCEPTION 'Removing franchise members is not supported; existing rankings must remain valid';
    END IF;
    v_config := v_existing.provider_config || jsonb_build_object('allowedMovieIds', v_ids, 'adminRevision', gen_random_uuid()::text);
    UPDATE public.collection_options SET name = btrim(p_name), browse_label = nullif(btrim(p_description), ''),
      active = p_active, provider_config = v_config WHERE id = p_id;
  ELSE
    IF p_expected_version IS NOT NULL OR p_active THEN
      RAISE EXCEPTION 'Create a new franchise inactive before activating it';
    END IF;
    v_config := jsonb_build_object('allowedMovieIds', v_ids, 'adminRevision', gen_random_uuid()::text);
    INSERT INTO public.collection_options (id, slug, category_id, kind, name, browse_label,
      active, provider_key, provider_mode, provider_config, entity_kind)
    VALUES (p_id, substring(p_id from 18), 'movies', 'franchise', btrim(p_name),
      nullif(btrim(p_description), ''), false, 'tmdb', 'franchise', v_config, 'movie');
  END IF;
  -- Keep catalogue rows and the membership allowlist synchronized in one transaction.
  FOR v_item IN SELECT value FROM jsonb_array_elements(v_items) LOOP
    v_position := v_position + 1;
    INSERT INTO public.collection_option_suggestions (option_id, item_id, item, display_order, active)
    VALUES (p_id, v_item->>'id', v_item, v_position, true)
    ON CONFLICT (option_id, item_id) DO UPDATE SET item = excluded.item,
      display_order = excluded.display_order, active = true;
  END LOOP;
  UPDATE public.collection_option_suggestions SET active = false
    WHERE option_id = p_id AND active
      AND NOT EXISTS (SELECT 1 FROM jsonb_array_elements(v_items) i WHERE i.value->>'id' = item_id);
  RETURN public.admin_get_movie_franchise(p_id);
END;
$fn$;

REVOKE ALL ON FUNCTION public.admin_get_movie_franchise(text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.admin_save_movie_franchise(text,text,text,text,jsonb,boolean) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.admin_get_movie_franchise(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_save_movie_franchise(text,text,text,text,jsonb,boolean) TO authenticated;
COMMIT;
