-- ONLY for a fresh disposable PostgreSQL database. Not a Supabase migration.
CREATE SCHEMA auth;
CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$
 SELECT nullif(current_setting('test.request_uid',true),'')::uuid
$$;
CREATE TABLE public.profiles (id uuid PRIMARY KEY);
CREATE TABLE public.follows (follower_id uuid NOT NULL, following_id uuid NOT NULL);
CREATE TABLE public.blocks (blocker_id uuid NOT NULL, blocked_user_id uuid NOT NULL);
CREATE TABLE public.collection_options (
 id text PRIMARY KEY, slug text NOT NULL, category_id text NOT NULL,
 kind text NOT NULL CONSTRAINT collection_options_kind_check CHECK (kind IN ('type','theme')),
 name text NOT NULL, active boolean NOT NULL DEFAULT true,
 provider_key text, provider_mode text, provider_config jsonb
);
CREATE TABLE public.collections (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL REFERENCES public.profiles(id),
 category text NOT NULL, topic text, type text, title text NOT NULL DEFAULT 'Test',
 status text NOT NULL DEFAULT 'draft', items jsonb NOT NULL DEFAULT '[]',
 published_at timestamptz, removed_at timestamptz,
 collection_option_id text REFERENCES public.collection_options(id)
);
CREATE TABLE public.notifications (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), recipient_user_id uuid NOT NULL, actor_user_id uuid NOT NULL,
 type text NOT NULL CONSTRAINT notifications_type_check CHECK (type IN ('like','comment','comment_reply','comment_like','follow','follow_request_accepted','announcement')),
 collection_id uuid REFERENCES public.collections(id)
);
