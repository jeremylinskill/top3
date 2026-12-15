-- LOCAL DISPOSABLE DATABASE ONLY. Apply the migration locally first.
-- Run using psql with ON_ERROR_STOP=1. Fixtures are rolled back.
-- A temporary collections-shaped table exercises the actual trigger function
-- without changing real profiles, user collections or firing publish hooks.
begin;

create function pg_temp.expect_franchise_check(p_sql text, p_constraint text)
returns void language plpgsql as $test$
declare v_constraint text;
begin
  begin
    execute p_sql;
  exception when check_violation then
    get stacked diagnostics v_constraint = constraint_name;
    if v_constraint is distinct from p_constraint then
      raise exception 'Expected %, received %', p_constraint, v_constraint;
    end if;
    return;
  end;
  raise exception 'Expected check violation: %', p_constraint;
end;
$test$;

-- Confirm the production-shaped table really has the new trigger installed.
do $test$
begin
  if not exists (select 1 from pg_trigger
      where tgrelid = 'public.collections'::regclass
        and tgname = 'enforce_movie_franchise_collection'
        and tgenabled <> 'D') then
    raise exception 'Franchise trigger is missing or disabled';
  end if;
  if not exists (select 1 from pg_trigger
      where tgrelid = 'public.collections'::regclass
        and tgname = 'enforce_movie_franchise_publication'
        and tgenabled <> 'D') then
    raise exception 'Franchise publication trigger is missing or disabled';
  end if;
end;
$test$;

insert into public.collection_options
  (id, slug, category_id, kind, name, active, provider_key, provider_mode, provider_config)
values
  ('__test_movie_franchise_a', '__test_movie_franchise_a', 'movies', 'franchise', 'Test only', false, 'tmdb', 'franchise', '{"allowedMovieIds":[101,102,103]}'),
  ('__test_movie_franchise_b', '__test_movie_franchise_b', 'movies', 'franchise', 'Test only B', true, 'tmdb', 'franchise', '{"allowedMovieIds":[101,104,105]}'),
  ('__test_movie_theme_a', '__test_movie_theme_a', 'movies', 'theme', 'Test theme', true, null, null, '{}');

select pg_temp.expect_franchise_check($sql$
  update public.collection_options set provider_config = '{}'
    where id = '__test_movie_franchise_a'
$sql$, 'collection_options_movie_franchise_config_check');
select pg_temp.expect_franchise_check($sql$
  update public.collection_options set provider_config = '{"allowedMovieIds":["101"]}'
    where id = '__test_movie_franchise_a'
$sql$, 'collection_options_movie_franchise_config_check');
select pg_temp.expect_franchise_check($sql$
  update public.collection_options set provider_config = '{"allowedMovieIds":[0,101]}'
    where id = '__test_movie_franchise_a'
$sql$, 'collection_options_movie_franchise_config_check');
select pg_temp.expect_franchise_check($sql$
  update public.collection_options set category_id = 'tv'
    where id = '__test_movie_franchise_a'
$sql$, 'collection_options_movie_franchise_config_check');

create temporary table franchise_test_collections (
  id integer primary key, collection_option_id text,
  category text not null, items jsonb not null, status text not null,
  published_at timestamptz
) on commit drop;
create trigger enforce_test_franchise
before insert or update of collection_option_id, category, items
on franchise_test_collections
for each row execute function public.enforce_movie_franchise_collection();
create trigger enforce_test_franchise_publication
before update of status, published_at
on franchise_test_collections
for each row execute function public.enforce_movie_franchise_collection('publish');

-- Legacy writes are unaffected; inactive options cannot create new lists.
insert into franchise_test_collections (id, collection_option_id, category, items, status) values
  (1, null, 'movies', '[{"id":"legacy","title":"Legacy"}]', 'draft'),
  (2, '__test_movie_theme_a', 'movies', '[{"id":"legacy","title":"Theme"}]', 'draft');
select pg_temp.expect_franchise_check($sql$
  insert into franchise_test_collections (id, collection_option_id, category, items, status) values
    (3, '__test_movie_franchise_a', 'movies', '[null,null,null]', 'draft')
$sql$, 'movie_franchise_active');

update public.collection_options set active = true where id = '__test_movie_franchise_a';
insert into franchise_test_collections (id, collection_option_id, category, items, status) values
  (3, '__test_movie_franchise_a', 'movies', '[null,null,null]', 'draft'),
  (4, '__test_movie_franchise_b', 'movies', '[{"id":"movie-101","title":"Shared film"},null,null]', 'draft');
select pg_temp.expect_franchise_check($sql$
  update franchise_test_collections set items = '[{"id":"movie-104","title":"Wrong franchise"},null,null]' where id = 3
$sql$, 'movie_franchise_membership');
select pg_temp.expect_franchise_check($sql$
  update franchise_test_collections set items = '[{"id":"fallback-101","title":"Unverified"},null,null]' where id = 3
$sql$, 'movie_franchise_items');
select pg_temp.expect_franchise_check($sql$
  update franchise_test_collections set items = '[{"id":"movie-101","title":"One"},{"id":"movie-101","title":"Duplicate"},null]' where id = 3
$sql$, 'movie_franchise_items');
select pg_temp.expect_franchise_check($sql$
  update franchise_test_collections set status = 'published' where id = 3
$sql$, 'movie_franchise_items');
select pg_temp.expect_franchise_check($sql$
  update franchise_test_collections set collection_option_id = null where id = 3
$sql$, 'movie_franchise_identity');
select pg_temp.expect_franchise_check($sql$
  update franchise_test_collections set category = 'tv' where id = 3
$sql$, 'movie_franchise_category');

update franchise_test_collections set items = '[{"id":"movie-101","title":"One"},{"id":"movie-102","title":"Two"},{"id":"movie-103","title":"Three"}]', status = 'published' where id = 3;
-- Item-only autosaves may temporarily have empty slots on a published list.
update franchise_test_collections set items = '[{"id":"movie-101","title":"One"},null,null]' where id = 3;
select pg_temp.expect_franchise_check($sql$
  update franchise_test_collections set status = 'published', published_at = now() where id = 3
$sql$, 'movie_franchise_items');
update public.collection_options set active = false where id = '__test_movie_franchise_a';
-- Existing list remains editable with eligible items after deactivation.
update franchise_test_collections set items = '[{"id":"movie-103","title":"Three"},{"id":"movie-102","title":"Two"},{"id":"movie-101","title":"One"}]' where id = 3;

rollback;
