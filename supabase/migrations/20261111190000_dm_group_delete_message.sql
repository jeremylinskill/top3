-- Group message author-only deletion with visible tombstones.
-- Development only.
BEGIN;

SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '30s';

DO $guard$
BEGIN
  IF to_regclass('public.dm_group_messages') IS NULL
     OR to_regclass('public.dm_group_members') IS NULL
     OR to_regclass('vault.decrypted_secrets') IS NULL
     OR to_regprocedure(
       'public.dm_group_can_read_message(uuid,uuid,timestamptz)'
     ) IS NULL
     OR to_regprocedure(
       'public.dm_group_delete_message(uuid)'
     ) IS NOT NULL
     OR NOT EXISTS (
       SELECT 1 FROM pg_policies
       WHERE schemaname = 'public'
         AND tablename = 'dm_group_messages'
         AND policyname = 'dm_group_messages_member_select'
     )
  THEN
    RAISE EXCEPTION 'STOP: Unexpected group message schema';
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

-- Sanitize any existing removed rows before making
-- tombstones visible to accepted members.
UPDATE public.dm_group_messages
SET body = 'Message deleted',
    shared_collection_id = NULL
WHERE removed_at IS NOT NULL
  AND (
    body IS DISTINCT FROM 'Message deleted'
    OR shared_collection_id IS NOT NULL
  );

-- Preserve the existing membership, join-time, and blocking
-- restrictions. Removed rows become readable only after
-- their original content has been sanitized.
DROP POLICY dm_group_messages_member_select
ON public.dm_group_messages;

CREATE POLICY dm_group_messages_member_select
ON public.dm_group_messages
FOR SELECT TO authenticated
USING (
  public.dm_group_can_read_message(
    group_id, sender_id, created_at
  )
);

-- Only the author, while an accepted member,
-- can replace their message with a tombstone.
CREATE FUNCTION public.dm_group_delete_message(
  p_message_id uuid
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $fn$
DECLARE
  v_user_id uuid := auth.uid();
  v_deleted_id uuid;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  UPDATE public.dm_group_messages AS msg
  SET body = 'Message deleted',
      shared_collection_id = NULL,
      removed_at = clock_timestamp()
  WHERE msg.id = p_message_id
    AND msg.sender_id = v_user_id
    AND msg.removed_at IS NULL
    AND EXISTS (
      SELECT 1
      FROM public.dm_group_members AS member
      WHERE member.group_id = msg.group_id
        AND member.user_id = v_user_id
        AND member.status = 'accepted'
    )
  RETURNING msg.id INTO v_deleted_id;

  IF v_deleted_id IS NULL THEN
    RAISE EXCEPTION 'Message unavailable';
  END IF;
END;
$fn$;

REVOKE ALL ON FUNCTION
  public.dm_group_delete_message(uuid)
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION
  public.dm_group_delete_message(uuid)
TO authenticated;

COMMIT;
