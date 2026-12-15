-- Movie franchise foundation. No franchise rows are seeded or activated here.
-- Existing type/theme options, collection data, and RLS policies are unchanged.

create function public.valid_movie_franchise_ids(p_ids jsonb)
returns boolean
language plpgsql
immutable
set search_path = ''
as $function$
declare
  v_id jsonb;
  v_text text;
begin
  if jsonb_typeof(p_ids) is distinct from 'array' then
    return false;
  end if;
  if jsonb_array_length(p_ids) = 0 then
    return false;
  end if;
  for v_id in select value from jsonb_array_elements(p_ids) loop
    v_text := v_id #>> '{}';
    if jsonb_typeof(v_id) is distinct from 'number'
       or v_text !~ '^[1-9][0-9]{0,15}$' then
      return false;
    end if;
    if v_text::numeric > 9007199254740991 then
      return false;
    end if;
  end loop;
  return true;
end;
$function$;

alter table public.collection_options
  drop constraint collection_options_kind_check,
  add constraint collection_options_kind_check
    check (kind in ('type', 'theme', 'franchise')),
  add constraint collection_options_movie_franchise_config_check
    check (kind <> 'franchise' or (
      category_id = 'movies'
      and provider_key is not distinct from 'tmdb'
      and provider_mode is not distinct from 'franchise'
      and public.valid_movie_franchise_ids(provider_config -> 'allowedMovieIds')
    ));

-- Direct writes from older clients must not bypass franchise membership.
-- The trigger reads the authoritative option, not client-supplied metadata.
-- A security definer with a fixed search path also works for inactive options.
create function public.enforce_movie_franchise_collection()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_allowed jsonb;
  v_active boolean;
  v_item jsonb;
  v_item_id text;
  v_same_option boolean := false;
  v_count integer := 0;
  v_seen text[] := array[]::text[];
begin
  if tg_op = 'UPDATE' then
    v_same_option := new.collection_option_id is not distinct from old.collection_option_id;
    if not v_same_option and exists (
      select 1 from public.collection_options
      where id = old.collection_option_id and kind = 'franchise'
    ) then
      raise exception 'A franchise collection cannot be reassigned to another option.'
        using errcode = '23514', constraint = 'movie_franchise_identity';
    end if;
  end if;

  if new.collection_option_id is null then
    return new;
  end if;
  select provider_config -> 'allowedMovieIds', active
    into v_allowed, v_active
    from public.collection_options
    where id = new.collection_option_id and kind = 'franchise'
    for share;
  if not found then
    return new;
  end if;

  if new.category is distinct from 'movies' then
    raise exception 'Franchise collections must belong to Movies.'
      using errcode = '23514', constraint = 'movie_franchise_category';
  end if;
  -- Deactivation stops new collections but does not strand existing lists.
  if not v_same_option and not v_active then
    raise exception 'This franchise is not currently available.'
      using errcode = '23514', constraint = 'movie_franchise_active';
  end if;
  if not public.valid_movie_franchise_ids(v_allowed) then
    raise exception 'Franchise movie eligibility is not configured.'
      using errcode = '23514', constraint = 'movie_franchise_membership';
  end if;
  if jsonb_typeof(new.items) is distinct from 'array' then
    raise exception 'Franchise selections must be an array.'
      using errcode = '23514', constraint = 'movie_franchise_items';
  end if;
  if jsonb_array_length(new.items) > 3 then
    raise exception 'A franchise list may contain at most three selections.'
      using errcode = '23514', constraint = 'movie_franchise_items';
  end if;
  for v_item in select value from jsonb_array_elements(new.items) loop
    if v_item = 'null'::jsonb then
      continue;
    end if;
    v_item_id := v_item ->> 'id';
    if jsonb_typeof(v_item) is distinct from 'object'
       or jsonb_typeof(v_item -> 'id') is distinct from 'string'
       or v_item_id !~ '^movie-[1-9][0-9]{0,15}$'
       or jsonb_typeof(v_item -> 'title') is distinct from 'string'
       or btrim(v_item ->> 'title') = '' then
      raise exception 'Franchise selections require a valid TMDB movie ID and title.'
        using errcode = '23514', constraint = 'movie_franchise_items';
    end if;
    if not (v_allowed @> jsonb_build_array(substring(v_item_id from 7)::numeric)) then
      raise exception 'This movie is not eligible for the selected franchise.'
        using errcode = '23514', constraint = 'movie_franchise_membership';
    end if;
    if v_item_id = any(v_seen) then
      raise exception 'A movie may appear only once in a franchise list.'
        using errcode = '23514', constraint = 'movie_franchise_items';
    end if;
    v_seen := array_append(v_seen, v_item_id);
    v_count := v_count + 1;
  end loop;
  -- Existing published collections are edited through item-only autosaves.
  -- Require three items at explicit publication, not on intermediate edits.
  if new.status = 'published' and (tg_op = 'INSERT' or tg_nargs > 0)
     and v_count <> 3 then
    raise exception 'Select three eligible movies before publishing.'
      using errcode = '23514', constraint = 'movie_franchise_items';
  end if;
  return new;
end;
$function$;

revoke all on function public.enforce_movie_franchise_collection() from public, anon, authenticated;

create trigger enforce_movie_franchise_collection
before insert or update of collection_option_id, category, items
on public.collections
for each row execute function public.enforce_movie_franchise_collection();

create trigger enforce_movie_franchise_publication
before update of status, published_at
on public.collections
for each row execute function public.enforce_movie_franchise_collection('publish');
