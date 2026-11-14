-- Top 3 group messaging management.
-- Development first: creator-only deletion and safe member leaving.
BEGIN;

SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '30s';

DO $guard$
BEGIN
  IF to_regclass('public.dm_group_conversations') IS NULL
     OR to_regclass('public.dm_group_members') IS NULL
     OR to_regclass('public.dm_group_messages') IS NULL
     OR to_regclass('public.dm_group_read_states') IS NULL
     OR to_regprocedure('public.dm_group_leave(uuid)') IS NULL
     OR to_regprocedure('public.dm_group_delete(uuid)') IS NOT NULL
     OR to_regclass('vault.decrypted_secrets') IS NULL THEN
    RAISE EXCEPTION 'STOP: Unexpected group messaging schema';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM vault.decrypted_secrets
    WHERE name = 'project_url'
      AND rtrim(decrypted_secret, '/') =
        'https://kkltzygebomopysklaqq.supabase.co'
  ) THEN
    RAISE EXCEPTION 'STOP: Group management is Development-only';
  END IF;

  -- All direct references to the group must support deletion.
  IF EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE contype = 'f'
      AND confrelid = 'public.dm_group_conversations'::regclass
      AND confdeltype <> 'c'
  ) THEN
    RAISE EXCEPTION 'STOP: Review non-cascading group references';
  END IF;
END;
$guard$;

-- Only the original creator can delete the entire group.
CREATE FUNCTION public.dm_group_delete(p_group_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $fn$
DECLARE
  v_user_id uuid := auth.uid();
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  IF p_group_id IS NULL THEN
    RAISE EXCEPTION 'Group unavailable';
  END IF;

  PERFORM 1
  FROM public.dm_group_conversations
  WHERE id = p_group_id
    AND created_by = v_user_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Only the group creator can delete this group';
  END IF;

  DELETE FROM public.dm_group_conversations
  WHERE id = p_group_id
    AND created_by = v_user_id;
END;
$fn$;

REVOKE ALL ON FUNCTION public.dm_group_delete(uuid)
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.dm_group_delete(uuid)
TO authenticated;

-- Preserve the existing member-leaving behaviour, but prevent
-- the creator from leaving a group without an administrator.
CREATE OR REPLACE FUNCTION public.dm_group_leave(p_group_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $fn$
DECLARE
  v_user_id uuid := auth.uid();
  v_creator_id uuid;
  v_now timestamptz := clock_timestamp();
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT created_by INTO v_creator_id
  FROM public.dm_group_conversations
  WHERE id = p_group_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Group unavailable';
  END IF;

  IF v_creator_id = v_user_id THEN
    RAISE EXCEPTION
      'Group creators must delete the group instead of leaving';
  END IF;

  UPDATE public.dm_group_members
  SET status = 'left',
      updated_at = v_now
  WHERE group_id = p_group_id
    AND user_id = v_user_id
    AND status = 'accepted';

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Group unavailable';
  END IF;

  DELETE FROM public.dm_group_read_states
  WHERE group_id = p_group_id
    AND user_id = v_user_id;
END;
$fn$;

REVOKE ALL ON FUNCTION public.dm_group_leave(uuid)
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.dm_group_leave(uuid)
TO authenticated;

COMMIT;
