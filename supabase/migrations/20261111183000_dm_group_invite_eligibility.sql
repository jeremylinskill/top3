-- Exclude previous group members from invitation suggestions.
-- Development-only.

BEGIN;

SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '30s';

DO $guard$
BEGIN
  IF to_regclass('public.dm_group_conversations') IS NULL
     OR to_regclass('public.dm_group_members') IS NULL
     OR to_regclass('vault.decrypted_secrets') IS NULL
     OR to_regprocedure(
       'public.dm_group_ineligible_invitees(uuid)'
     ) IS NOT NULL THEN
    RAISE EXCEPTION 'STOP: Unexpected group schema';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM vault.decrypted_secrets
    WHERE name = 'project_url'
      AND rtrim(decrypted_secret, '/') =
        'https://kkltzygebomopysklaqq.supabase.co'
  ) THEN
    RAISE EXCEPTION 'STOP: Development-only migration';
  END IF;
END;
$guard$;

CREATE FUNCTION public.dm_group_ineligible_invitees(
  p_group_id uuid
)
RETURNS uuid[]
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $fn$
DECLARE
  v_user_id uuid := auth.uid();
  v_ids uuid[];
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  -- Only an accepted group creator can inspect this data.
  IF NOT EXISTS (
    SELECT 1
    FROM public.dm_group_conversations c
    JOIN public.dm_group_members creator
      ON creator.group_id = c.id
     AND creator.user_id = v_user_id
     AND creator.status = 'accepted'
    WHERE c.id = p_group_id
      AND c.created_by = v_user_id
  ) THEN
    RAISE EXCEPTION 'Group unavailable';
  END IF;

  SELECT COALESCE(
    array_agg(m.user_id),
    ARRAY[]::uuid[]
  )
  INTO v_ids
  FROM public.dm_group_members m
  WHERE m.group_id = p_group_id
    AND m.status IN ('left', 'declined');

  RETURN v_ids;
END;
$fn$;

REVOKE ALL ON FUNCTION
  public.dm_group_ineligible_invitees(uuid)
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION
  public.dm_group_ineligible_invitees(uuid)
TO authenticated;

COMMIT;
