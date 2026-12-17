-- Disposable fixture database only; no network or actual push delivery.
BEGIN;
DO $test$
DECLARE
  sender uuid := '00000000-0000-0000-0000-000000000001';
  recipient uuid := '00000000-0000-0000-0000-000000000002';
  other_user uuid := '00000000-0000-0000-0000-000000000003';
  option_a text := 'movies-franchise-phase2-a';
  request_id uuid; list_id uuid;
  invalid_case record;
BEGIN
  INSERT INTO public.profiles VALUES(sender),(recipient),(other_user);
  INSERT INTO public.follows VALUES(sender,recipient);
  INSERT INTO public.collection_options(id,slug,category_id,kind,name,active,provider_key,provider_mode,provider_config) VALUES
    (option_a,'phase2-a','movies','franchise','Franchise A',true,'tmdb','franchise','{"allowedMovieIds":[101,102,103]}'),
    ('movies-franchise-inactive','inactive','movies','franchise','Inactive',false,'tmdb','franchise','{"allowedMovieIds":[101,102,103]}'),
    ('movies-franchise-short','short','movies','franchise','Short',true,'tmdb','franchise','{"allowedMovieIds":[101,101,102]}'),
    ('movies-theme-example','example','movies','theme','Theme',true,null,null,'{}');
  PERFORM set_config('test.request_uid',sender::text,true);
  FOR invalid_case IN SELECT * FROM (VALUES
      ('tv',option_a,'Invalid movie franchise'),
      ('movies','movies-theme-example','Invalid movie franchise'),
      ('movies','movies-franchise-inactive','Invalid or inactive movie franchise'),
      ('movies','movies-franchise-short','Invalid or inactive movie franchise'),
      ('movies','movies-franchise-missing','Invalid or inactive movie franchise')
    ) AS t(category_id,option_id,expected_error) LOOP
    BEGIN
      PERFORM public.send_top3_request(recipient,invalid_case.category_id,'franchise',invalid_case.option_id,null);
      RAISE EXCEPTION 'Invalid request unexpectedly succeeded';
    EXCEPTION WHEN raise_exception THEN
      IF SQLERRM <> invalid_case.expected_error THEN RAISE; END IF;
    END;
  END LOOP;
  BEGIN
    PERFORM public.send_top3_request(other_user,'movies','franchise',option_a,null);
    RAISE EXCEPTION 'Non-followed recipient accepted';
  EXCEPTION WHEN raise_exception THEN
    IF SQLERRM <> 'You must follow this person to request a Top 3' THEN RAISE; END IF;
  END;
  INSERT INTO public.blocks VALUES(recipient,sender);
  BEGIN
    PERFORM public.send_top3_request(recipient,'movies','franchise',option_a,null);
    RAISE EXCEPTION 'Blocked recipient accepted';
  EXCEPTION WHEN raise_exception THEN
    IF SQLERRM <> 'Requests are not available between these accounts' THEN RAISE; END IF;
  END;
  DELETE FROM public.blocks;
  request_id := public.send_top3_request(recipient,'movies','franchise',option_a,'Untrusted label');
  IF NOT EXISTS(SELECT 1 FROM public.top3_requests r WHERE r.id=request_id AND r.topic_label='Franchise A' AND r.option_id=option_a AND r.status='pending')
    OR (SELECT count(*) FROM public.notifications n WHERE n.top3_request_id=request_id AND n.type='top3_request')<>1 THEN
    RAISE EXCEPTION 'Request or notification missing';
  END IF;
  BEGIN
    PERFORM public.send_top3_request(recipient,'movies','franchise',option_a,null);
    RAISE EXCEPTION 'Duplicate request accepted';
  EXCEPTION WHEN raise_exception THEN
    IF SQLERRM <> 'You already have a pending request for this topic' THEN RAISE; END IF;
  END;
  INSERT INTO public.collections(user_id,category,collection_option_id,items,status,published_at)
  VALUES(recipient,'movies',option_a,'[{"id":"movie-101","title":"One"},{"id":"movie-102","title":"Two"},{"id":"movie-103","title":"Three"}]','published',now()) RETURNING id INTO list_id;
  IF NOT EXISTS(SELECT 1 FROM public.top3_requests r WHERE r.id=request_id AND r.fulfilled_collection_id=list_id AND r.status='fulfilled') THEN
    RAISE EXCEPTION 'Real franchise request did not fulfill';
  END IF;
  PERFORM public.send_top3_request(recipient,'movies','overall',null,null);
  PERFORM public.send_top3_request(recipient,'movies','theme','movies-theme-example',null);
  PERFORM public.send_top3_request(recipient,'movies','genre','action',null);
  PERFORM public.send_top3_request(recipient,'tv','overall',null,null);
  BEGIN
    PERFORM public.send_top3_request(recipient,'movies','franchise',option_a,null);
    RAISE EXCEPTION 'Rate limit bypassed';
  EXCEPTION WHEN raise_exception THEN
    IF SQLERRM <> 'Daily limit reached. Try again tomorrow' THEN RAISE; END IF;
  END;
  INSERT INTO public.notification_campaigns VALUES
    ('draft',null,null,null),('scheduled','movies','overall',null),
    ('scheduled','movies','genre','action'),('scheduled','movies','theme','movies-theme-example'),
    ('draft','movies','franchise',option_a),('scheduled','movies','franchise',option_a);
  FOR invalid_case IN SELECT * FROM (VALUES
      ('tv',option_a),('movies',null),('movies','movies-theme-example')
    ) AS t(category_id,option_id) LOOP
    BEGIN
      INSERT INTO public.notification_campaigns VALUES('scheduled',invalid_case.category_id,'franchise',invalid_case.option_id);
      RAISE EXCEPTION 'Invalid franchise campaign accepted';
    EXCEPTION WHEN check_violation THEN NULL;
    END;
  END LOOP;
END;
$test$;
ROLLBACK;
