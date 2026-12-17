-- Phase 2: enable curated movie franchise requests and campaign destinations.
-- No campaign sends, schedule changes, native builds, or broadcast flag changes.
BEGIN;
SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '60s';
-- Compare the old campaign CHECK to a known equivalent constraint before replacing it.
CREATE TEMP TABLE phase2_expected_campaign_check (
  status text, category_id text, destination_kind text, option_id text,
  CONSTRAINT phase2_expected_destination CHECK (
    (status = 'draft' and category_id is null and destination_kind is null and option_id is null)
    or (category_id is not null and destination_kind is not null and (
      (destination_kind = 'overall' and option_id is null)
      or (destination_kind in ('type', 'theme') and option_id is not null and length(btrim(option_id)) between 1 and 128)
      or (destination_kind = 'genre' and option_id is not null and option_id ~ '^[a-z0-9][a-z0-9-]{0,127}$')
    ))
  )
) ON COMMIT DROP;
DO $preflight$
DECLARE old_body text; actual_check text; expected_check text;
BEGIN
  SELECT md5(btrim(regexp_replace(prosrc, '[[:space:]]+', ' ', 'g'))) INTO old_body
    FROM pg_proc WHERE oid=to_regprocedure('public.send_top3_request(uuid,text,text,text,text)');
  IF old_body IS DISTINCT FROM '1e250194c7d0b8a4a4f9470eca33b36a' THEN
    RAISE EXCEPTION 'STOP: request sending RPC differs from the reviewed Phase 1 baseline';
  END IF;
  SELECT pg_get_constraintdef(oid) INTO actual_check FROM pg_constraint
    WHERE conrelid='public.notification_campaigns'::regclass AND conname='notification_campaigns_destination_check' AND convalidated;
  SELECT pg_get_constraintdef(oid) INTO expected_check FROM pg_constraint
    WHERE conrelid='pg_temp.phase2_expected_campaign_check'::regclass AND conname='phase2_expected_destination';
  IF actual_check IS DISTINCT FROM expected_check THEN
    RAISE EXCEPTION 'STOP: campaign destination constraint differs from reviewed baseline';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.top3_requests'::regclass
      AND conname='top3_requests_franchise_category_check' AND convalidated)
     OR to_regprocedure('public.valid_movie_franchise_ids(jsonb)') IS NULL THEN
    RAISE EXCEPTION 'STOP: franchise foundation missing';
  END IF;
END;
$preflight$;

CREATE OR REPLACE FUNCTION public.send_top3_request(p_recipient_user_id uuid,p_category_id text,p_kind text,p_option_id text DEFAULT NULL,p_topic_label text DEFAULT NULL)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_temp AS $$
DECLARE sender uuid := auth.uid(); cleaned_option text:=nullif(btrim(coalesce(p_option_id,'')),'');
  label text; result_id uuid; option_record record;
BEGIN
  IF sender IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;
  IF p_recipient_user_id IS NULL OR p_recipient_user_id=sender THEN RAISE EXCEPTION 'Invalid recipient'; END IF;
  -- Serialize rate-limit checks per sender, including concurrent requests.
  PERFORM pg_advisory_xact_lock(hashtextextended('top3-request:' || sender::text,0));
  IF NOT EXISTS(SELECT 1 FROM public.follows WHERE follower_id=sender AND following_id=p_recipient_user_id) THEN
    RAISE EXCEPTION 'You must follow this person to request a Top 3';
  END IF;
  IF EXISTS (SELECT 1 FROM public.blocks WHERE
    (blocker_id=sender AND blocked_user_id=p_recipient_user_id) OR
    (blocker_id=p_recipient_user_id AND blocked_user_id=sender)) THEN
    RAISE EXCEPTION 'Requests are not available between these accounts';
  END IF;
  IF (SELECT count(*) FROM public.top3_requests WHERE requester_user_id=sender
       AND created_at>now()-interval '24 hours')>=5 THEN
    RAISE EXCEPTION 'Daily limit reached. Try again tomorrow';
  END IF;
  IF p_category_id NOT IN ('movies','tv','books','games','albums','artists','songs','podcasts') OR
     p_kind NOT IN ('overall','type','theme','genre','franchise') THEN RAISE EXCEPTION 'Invalid category or topic'; END IF;
  IF p_kind='overall' THEN
    IF cleaned_option IS NOT NULL THEN RAISE EXCEPTION 'Unexpected topic ID'; END IF;
    label := CASE p_category_id WHEN 'tv' THEN 'TV Shows' WHEN 'games' THEN 'Video Games'
             WHEN 'albums' THEN 'Albums' WHEN 'artists' THEN 'Artists' WHEN 'songs' THEN 'Songs'
             WHEN 'books' THEN 'Books' WHEN 'podcasts' THEN 'Podcasts' ELSE 'Movies' END;
  ELSIF p_kind='franchise' THEN
    IF p_category_id IS DISTINCT FROM 'movies' OR cleaned_option IS NULL
       OR cleaned_option !~ '^movies-franchise-[a-z0-9]+(-[a-z0-9]+)*$'
       OR length(cleaned_option)>100 THEN RAISE EXCEPTION 'Invalid movie franchise'; END IF;
    SELECT id,name INTO option_record FROM public.collection_options
      WHERE id=cleaned_option AND category_id='movies' AND kind='franchise' AND active=true
        AND provider_key='tmdb' AND provider_mode='franchise'
        AND public.valid_movie_franchise_ids(provider_config->'allowedMovieIds')
        AND (SELECT count(DISTINCT value) FROM jsonb_array_elements(
          CASE WHEN jsonb_typeof(provider_config->'allowedMovieIds')='array'
          THEN provider_config->'allowedMovieIds' ELSE '[]'::jsonb END))>=3
      FOR SHARE;
    IF NOT FOUND THEN RAISE EXCEPTION 'Invalid or inactive movie franchise'; END IF;
    label := option_record.name;
  ELSIF p_kind IN ('type','theme') THEN
    SELECT id,name INTO option_record FROM public.collection_options
     WHERE id=cleaned_option AND category_id=p_category_id AND kind=p_kind AND active=true;
    IF NOT FOUND THEN RAISE EXCEPTION 'Invalid or inactive Top 3 topic'; END IF;
    label := option_record.name;
  ELSE
    SELECT g.label INTO label FROM public.top3_request_genres g
      WHERE g.category_id=p_category_id AND g.genre_id=cleaned_option;
    IF NOT FOUND THEN RAISE EXCEPTION 'Invalid Top 3 genre'; END IF;
  END IF;
  IF EXISTS (SELECT 1 FROM public.top3_requests WHERE requester_user_id=sender
    AND recipient_user_id=p_recipient_user_id AND category_id=p_category_id
    AND destination_kind=p_kind AND coalesce(option_id,'')=coalesce(cleaned_option,'')
    AND status='pending') THEN RAISE EXCEPTION 'You already have a pending request for this topic'; END IF;
  INSERT INTO public.top3_requests(requester_user_id,recipient_user_id,category_id,destination_kind,option_id,topic_label)
    VALUES(sender,p_recipient_user_id,p_category_id,p_kind,cleaned_option,label) RETURNING id INTO result_id;
  INSERT INTO public.notifications(recipient_user_id,actor_user_id,type,top3_request_id)
    VALUES(p_recipient_user_id,sender,'top3_request',result_id);
  RETURN result_id;
END;
$$;

-- CREATE OR REPLACE retains grants; explicitly verify access rather than broadening it.
DO $permissions$
BEGIN
  IF has_function_privilege('anon','public.send_top3_request(uuid,text,text,text,text)','EXECUTE')
     OR NOT has_function_privilege('authenticated','public.send_top3_request(uuid,text,text,text,text)','EXECUTE') THEN
    RAISE EXCEPTION 'STOP: unexpected request RPC permissions';
  END IF;
END;
$permissions$;
ALTER TABLE public.notification_campaigns DROP CONSTRAINT notification_campaigns_destination_check;
ALTER TABLE public.notification_campaigns ADD CONSTRAINT notification_campaigns_destination_check CHECK (
  (status = 'draft' and category_id is null and destination_kind is null and option_id is null)
  or (category_id is not null and destination_kind is not null and (
    (destination_kind = 'overall' and option_id is null)
    or (destination_kind in ('type', 'theme') and option_id is not null and length(btrim(option_id)) between 1 and 128)
    or (destination_kind = 'genre' and option_id is not null and option_id ~ '^[a-z0-9][a-z0-9-]{0,127}$')
    or (destination_kind = 'franchise' and category_id = 'movies' and option_id is not null
      and length(option_id) <= 100 and option_id ~ '^movies-franchise-[a-z0-9]+(-[a-z0-9]+)*$')
  ))
);
COMMIT;
