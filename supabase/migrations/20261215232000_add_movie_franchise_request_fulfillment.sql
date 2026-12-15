-- Prepare franchise fulfillment without enabling franchise request sending.
-- The existing send_top3_request RPC continues to reject franchise destinations.
BEGIN;
SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '45s';
DO $preflight$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint
      WHERE conrelid = 'public.top3_requests'::regclass
        AND conname = 'top3_requests_destination_kind_check' AND convalidated
        AND position('franchise' in pg_get_constraintdef(oid)) = 0)
     OR to_regprocedure('public.top3_request_collection_matches(public.top3_requests,public.collections)') IS NULL
     OR to_regprocedure('public.valid_movie_franchise_ids(jsonb)') IS NULL
     OR to_regprocedure('public.send_top3_request(uuid,text,text,text,text)') IS NULL THEN
    RAISE EXCEPTION 'STOP: unexpected request or franchise foundation';
  END IF;
END;
$preflight$;

ALTER TABLE public.top3_requests
  DROP CONSTRAINT top3_requests_destination_kind_check,
  ADD CONSTRAINT top3_requests_destination_kind_check
    CHECK (destination_kind IN ('overall','type','theme','genre','franchise')),
  ADD CONSTRAINT top3_requests_franchise_category_check
    CHECK (destination_kind <> 'franchise' OR category_id = 'movies');

-- Both automatic publication fulfillment and the manual completion RPC call
-- this matcher. Return false, not SQL NULL, for any non-match.
CREATE OR REPLACE FUNCTION public.top3_request_collection_matches(r public.top3_requests,c public.collections)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public,pg_temp
AS $$
 SELECT coalesce(c.user_id = r.recipient_user_id AND c.category = r.category_id
   AND c.status='published' AND c.published_at IS NOT NULL AND c.removed_at IS NULL
   AND CASE
     WHEN r.destination_kind='overall' THEN
       c.collection_option_id IS NULL AND
       (c.topic IS NULL OR lower(btrim(c.topic))='general') AND
       (c.type IS NULL OR lower(btrim(c.type))='general')
     WHEN r.destination_kind IN ('type','theme') THEN c.collection_option_id = r.option_id
     WHEN r.destination_kind='franchise' THEN
       r.category_id='movies' AND c.collection_option_id = r.option_id
       AND EXISTS (
         SELECT 1 FROM public.collection_options o
         WHERE o.id=r.option_id AND o.category_id='movies' AND o.kind='franchise'
           AND public.valid_movie_franchise_ids(o.provider_config->'allowedMovieIds')
           AND CASE WHEN jsonb_typeof(c.items)='array' THEN jsonb_array_length(c.items)=3 ELSE false END
           AND (SELECT count(DISTINCT item->>'id')=3 AND coalesce(bool_and(
             jsonb_typeof(item)='object'
             AND jsonb_typeof(item->'id')='string'
             AND jsonb_typeof(item->'title')='string'
             AND btrim(item->>'title')<>''
             AND EXISTS (
               SELECT 1 FROM jsonb_array_elements(o.provider_config->'allowedMovieIds') AS allowed(movie_id)
               WHERE item->>'id' = 'movie-' || (movie_id #>> '{}')
             )
           ),false)
           FROM jsonb_array_elements(CASE WHEN jsonb_typeof(c.items)='array' THEN c.items ELSE '[]'::jsonb END) AS entries(item))
       )
     ELSE c.collection_option_id IS NULL AND lower(btrim(coalesce(c.topic,'')))=lower(btrim(r.topic_label))
   END, false);
$$;
REVOKE ALL ON FUNCTION public.top3_request_collection_matches(public.top3_requests,public.collections) FROM PUBLIC,anon,authenticated;
COMMIT;
