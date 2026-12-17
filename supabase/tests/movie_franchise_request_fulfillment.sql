-- Disposable test database only. Fixtures roll back.
BEGIN;
DO $test$
DECLARE
 sender uuid := '00000000-0000-0000-0000-000000000001';
 recipient uuid := '00000000-0000-0000-0000-000000000002';
 other_user uuid := '00000000-0000-0000-0000-000000000003';
 option_a text := 'movies-franchise-test-a';
 option_b text := 'movies-franchise-test-b';
 good_items jsonb := '[{"id":"movie-101","title":"One"},{"id":"movie-102","title":"Two"},{"id":"movie-103","title":"Three"}]';
 list_a uuid; list_b uuid; list_general uuid; list_other uuid; request_a uuid; request_b uuid; request_manual uuid; request_theme uuid;
 r public.top3_requests%ROWTYPE; c public.collections%ROWTYPE;
BEGIN
 INSERT INTO public.profiles VALUES (sender),(recipient),(other_user);
 INSERT INTO public.follows VALUES(sender,recipient);
 INSERT INTO public.collection_options(id,slug,category_id,kind,name,active,provider_key,provider_mode,provider_config) VALUES
  (option_a,'test-a','movies','franchise','Test A',true,'tmdb','franchise','{"allowedMovieIds":[101,102,103]}'),
  (option_b,'test-b','movies','franchise','Test B',true,'tmdb','franchise','{"allowedMovieIds":[101,102,103]}'),
  ('test-theme','test-theme','movies','theme','Test theme',true,null,null,'{}');
 PERFORM set_config('test.request_uid',sender::text,true);
 BEGIN
   PERFORM public.send_top3_request(recipient,'movies','franchise',option_a,null);
   RAISE EXCEPTION 'Franchise sending should still be disabled';
 EXCEPTION WHEN raise_exception THEN
   IF SQLERRM <> 'Invalid category or topic' THEN RAISE; END IF;
 END;
 -- Seed requests directly as the local test owner, never through a client RPC.
 INSERT INTO public.top3_requests(requester_user_id,recipient_user_id,category_id,destination_kind,option_id,topic_label)
 VALUES(sender,recipient,'movies','franchise',option_a,'Test A') RETURNING id INTO request_a;
 INSERT INTO public.top3_requests(requester_user_id,recipient_user_id,category_id,destination_kind,option_id,topic_label)
 VALUES(sender,recipient,'movies','franchise',option_b,'Test B') RETURNING id INTO request_b;
 INSERT INTO public.collections(user_id,category,topic,status,items,published_at)
 VALUES(recipient,'movies','Test A','published',good_items,now()) RETURNING id INTO list_general;
 INSERT INTO public.collections(user_id,category,collection_option_id,status,items,published_at)
 VALUES(other_user,'movies',option_a,'published',good_items,now()) RETURNING id INTO list_other;
 INSERT INTO public.collections(user_id,category,collection_option_id,status,items,published_at)
 VALUES(recipient,'movies',option_b,'published',good_items,now()) RETURNING id INTO list_b;
 IF (SELECT status FROM public.top3_requests WHERE id=request_a) <> 'pending'
    OR (SELECT fulfilled_collection_id FROM public.top3_requests WHERE id=request_b) IS DISTINCT FROM list_b THEN
   RAISE EXCEPTION 'Wrong franchise, owner or ordinary list matched';
 END IF;
 INSERT INTO public.collections(user_id,category,collection_option_id,items)
 VALUES(recipient,'movies',option_a,good_items) RETURNING id INTO list_a;
 IF (SELECT status FROM public.top3_requests WHERE id=request_a) <> 'pending' THEN RAISE EXCEPTION 'Draft matched'; END IF;
 UPDATE public.collections SET status='published',published_at=now() WHERE id=list_a;
 IF (SELECT fulfilled_collection_id FROM public.top3_requests WHERE id=request_a) IS DISTINCT FROM list_a
    OR (SELECT count(*) FROM public.notifications WHERE top3_request_id=request_a AND type='top3_request_fulfilled')<>1 THEN
   RAISE EXCEPTION 'Automatic fulfillment failed';
 END IF;
 UPDATE public.collections SET published_at=now()+interval '1 second' WHERE id=list_a;
 IF (SELECT count(*) FROM public.notifications WHERE top3_request_id=request_a)<>1 THEN RAISE EXCEPTION 'Duplicate fulfillment notification'; END IF;
 INSERT INTO public.top3_requests(requester_user_id,recipient_user_id,category_id,destination_kind,option_id,topic_label)
 VALUES(sender,recipient,'movies','franchise',option_a,'Test A') RETURNING id INTO request_manual;
 PERFORM set_config('test.request_uid',recipient::text,true);
 SELECT * INTO r FROM public.top3_requests WHERE id=request_manual;
 SELECT * INTO c FROM public.collections WHERE id=list_a;
 IF public.top3_request_collection_matches(r,c) IS DISTINCT FROM true THEN RAISE EXCEPTION 'Matching list rejected'; END IF;
 c.removed_at:=now();
 IF public.top3_request_collection_matches(r,c) IS DISTINCT FROM false THEN RAISE EXCEPTION 'Removed list matched'; END IF;
 c.removed_at:=null; c.category:='tv';
 IF public.top3_request_collection_matches(r,c) IS DISTINCT FROM false THEN RAISE EXCEPTION 'Wrong category matched'; END IF;
 c.category:='movies'; c.items:='{}';
 IF public.top3_request_collection_matches(r,c) IS DISTINCT FROM false THEN RAISE EXCEPTION 'Malformed items matched'; END IF;
 c.items:='[{"id":"movie-101","title":"One"},{"id":"movie-101","title":"One"},{"id":"movie-103","title":"Three"}]';
 IF public.top3_request_collection_matches(r,c) IS DISTINCT FROM false THEN RAISE EXCEPTION 'Duplicate movies matched'; END IF;
 c.items:='[{"id":"movie-101","title":"One"},{"id":"movie-999","title":"Wrong"},{"id":"movie-103","title":"Three"}]';
 IF public.top3_request_collection_matches(r,c) IS DISTINCT FROM false THEN RAISE EXCEPTION 'Ineligible movie matched'; END IF;
 BEGIN
   PERFORM public.complete_top3_request(request_manual,list_general);
   RAISE EXCEPTION 'Ordinary list accepted by manual completion';
 EXCEPTION WHEN raise_exception THEN
   IF SQLERRM <> 'The published Top 3 does not match this request' THEN RAISE; END IF;
 END;
 UPDATE public.collections SET items='[{"id":"movie-101","title":"One"},null,null]' WHERE id=list_a;
 BEGIN
   PERFORM public.complete_top3_request(request_manual,list_a);
   RAISE EXCEPTION 'Incomplete published list accepted';
 EXCEPTION WHEN raise_exception THEN
   IF SQLERRM <> 'The published Top 3 does not match this request' THEN RAISE; END IF;
 END;
 UPDATE public.collections SET items=good_items WHERE id=list_a;
 UPDATE public.collection_options SET active=false WHERE id=option_a;
 IF public.complete_top3_request(request_manual,list_a) IS DISTINCT FROM true THEN RAISE EXCEPTION 'Existing valid ranking could not fulfill request after deactivation'; END IF;
 IF (SELECT count(*) FROM public.notifications WHERE top3_request_id=request_manual AND type='top3_request_fulfilled')<>1 THEN RAISE EXCEPTION 'Manual notification missing'; END IF;
 -- Legacy null-option mismatch previously returned SQL NULL, which could bypass NOT in the RPC.
 INSERT INTO public.top3_requests(requester_user_id,recipient_user_id,category_id,destination_kind,option_id,topic_label)
 VALUES(sender,recipient,'movies','theme','test-theme','Test theme') RETURNING id INTO request_theme;
 BEGIN
   PERFORM public.complete_top3_request(request_theme,list_general);
   RAISE EXCEPTION 'Legacy theme request accepted missing option';
 EXCEPTION WHEN raise_exception THEN
   IF SQLERRM <> 'The published Top 3 does not match this request' THEN RAISE; END IF;
 END;
 SELECT * INTO r FROM public.top3_requests WHERE id=request_theme;
 SELECT * INTO c FROM public.collections WHERE id=list_general;
 c.collection_option_id:='test-theme';
 IF public.top3_request_collection_matches(r,c) IS DISTINCT FROM true THEN RAISE EXCEPTION 'Legacy theme match broken'; END IF;
 r.destination_kind:='type';
 IF public.top3_request_collection_matches(r,c) IS DISTINCT FROM true THEN RAISE EXCEPTION 'Legacy type match broken'; END IF;
 r.destination_kind:='genre'; r.topic_label:='Test A'; c.collection_option_id:=null;
 IF public.top3_request_collection_matches(r,c) IS DISTINCT FROM true THEN RAISE EXCEPTION 'Legacy genre match broken'; END IF;
 r.destination_kind:='overall'; c.topic:=null;
 IF public.top3_request_collection_matches(r,c) IS DISTINCT FROM true THEN RAISE EXCEPTION 'Legacy overall match broken'; END IF;
END;
$test$;
ROLLBACK;
