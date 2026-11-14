-- Separate author deletion from moderation removal.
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
       'public.dm_group_delete_message(uuid)'
     ) IS NULL
     OR to_regprocedure(
       'public.dm_group_signal_removed_message()'
     ) IS NULL
     OR to_regprocedure(
       'public.dm_group_enforce_deleted_tombstone()'
     ) IS NOT NULL
     OR EXISTS (
       SELECT 1 FROM information_schema.columns
       WHERE table_schema = 'public'
         AND table_name = 'dm_group_messages'
         AND column_name = 'deleted_at'
     )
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

ALTER TABLE public.dm_group_messages
ADD COLUMN deleted_at timestamptz;

-- Migrate previously sanitized deletion placeholders.
-- Rows with other removal states remain hidden.
UPDATE public.dm_group_messages
SET deleted_at = removed_at,
    removed_at = NULL
WHERE removed_at IS NOT NULL
  AND body = 'Message deleted'
  AND shared_collection_id IS NULL;

-- Moderator removals are hidden; author-deleted messages
-- remain visible as sanitized placeholders.
DROP POLICY dm_group_messages_member_select
ON public.dm_group_messages;

CREATE POLICY dm_group_messages_member_select
ON public.dm_group_messages
FOR SELECT TO authenticated
USING (
  removed_at IS NULL
  AND public.dm_group_can_read_message(
    group_id, sender_id, created_at
  )
);

-- Once deleted, never restore original message content
-- or a shared collection reference through another update.
CREATE FUNCTION public.dm_group_enforce_deleted_tombstone()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $fn$
BEGIN
  IF OLD.deleted_at IS NOT NULL THEN
    NEW.deleted_at := OLD.deleted_at;
  END IF;

  IF NEW.deleted_at IS NOT NULL THEN
    NEW.body := 'Message deleted';
    NEW.shared_collection_id := NULL;
  END IF;

  RETURN NEW;
END;
$fn$;

REVOKE ALL ON FUNCTION
  public.dm_group_enforce_deleted_tombstone()
FROM PUBLIC, anon, authenticated;

CREATE TRIGGER dm_group_guard_author_deleted_message
BEFORE UPDATE ON public.dm_group_messages
FOR EACH ROW
EXECUTE FUNCTION public.dm_group_enforce_deleted_tombstone();

-- Replace author deletion with the dedicated deleted_at field.
CREATE OR REPLACE FUNCTION public.dm_group_delete_message(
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
      deleted_at = clock_timestamp()
  WHERE msg.id = p_message_id
    AND msg.sender_id = v_user_id
    AND msg.deleted_at IS NULL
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

-- Reuse the existing metadata-only Realtime refresh
-- mechanism for author deletion.
CREATE TRIGGER dm_group_signal_author_message_deletion
AFTER UPDATE OF deleted_at
ON public.dm_group_messages
FOR EACH ROW
WHEN (OLD.deleted_at IS DISTINCT FROM NEW.deleted_at)
EXECUTE FUNCTION public.dm_group_signal_removed_message();

COMMIT;
