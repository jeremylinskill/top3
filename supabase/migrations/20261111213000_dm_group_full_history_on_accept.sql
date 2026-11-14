-- Allow accepted group members to read earlier messages.
-- Pending, declined and departed members remain excluded.
-- Development only.
BEGIN;

SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '30s';

DO $guard$
BEGIN
  IF to_regprocedure(
    'public.dm_group_can_read_message(uuid,uuid,timestamptz)'
  ) IS NULL
     OR to_regclass('vault.decrypted_secrets') IS NULL
  THEN
    RAISE EXCEPTION 'STOP: Expected schema missing';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM vault.decrypted_secrets
    WHERE name = 'project_url'
      AND rtrim(decrypted_secret, '/') =
        'https://kkltzygebomopysklaqq.supabase.co'
  ) THEN
    RAISE EXCEPTION 'STOP: Development only';
  END IF;

  IF position(
    'p_created_at >= gm.joined_at'
    IN pg_get_functiondef(
      'public.dm_group_can_read_message(uuid,uuid,timestamptz)'::regprocedure
    )
  ) = 0 THEN
    RAISE EXCEPTION 'STOP: Unexpected message history policy';
  END IF;
END;
$guard$;

CREATE OR REPLACE FUNCTION public.dm_group_can_read_message(
  p_group_id uuid,
  p_sender_id uuid,
  p_created_at timestamptz
)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = ''
AS $fn$
  SELECT (SELECT auth.uid()) IS NOT NULL
    AND EXISTS (
      SELECT 1
      FROM public.dm_group_members gm
      WHERE gm.group_id = p_group_id
        AND gm.user_id = (SELECT auth.uid())
        AND gm.status = 'accepted'
        AND gm.joined_at IS NOT NULL
    )
    AND NOT EXISTS (
      SELECT 1 FROM public.blocks b
      WHERE (
        b.blocker_id = (SELECT auth.uid())
        AND b.blocked_user_id = p_sender_id
      ) OR (
        b.blocker_id = p_sender_id
        AND b.blocked_user_id = (SELECT auth.uid())
      )
    );
$fn$;

COMMIT;
