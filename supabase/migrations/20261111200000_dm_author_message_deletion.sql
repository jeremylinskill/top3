-- Author-initiated one-to-one message deletion.
-- Separate from moderator removed_at.
-- Development only.

BEGIN;

SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '30s';

DO $guard$
BEGIN
  IF to_regclass('public.dm_messages') IS NULL
     OR to_regclass('public.dm_conversations') IS NULL
     OR to_regclass('public.reports') IS NULL
     OR to_regclass('vault.decrypted_secrets') IS NULL
     OR to_regprocedure(
       'public.dm_signal_removed_message()'
     ) IS NULL
     OR to_regprocedure(
       'public.dm_delete_message(uuid)'
     ) IS NOT NULL
     OR to_regclass(
       'public.dm_deleted_message_evidence'
     ) IS NOT NULL
     OR EXISTS (
       SELECT 1
       FROM information_schema.columns
       WHERE table_schema = 'public'
         AND table_name = 'dm_messages'
         AND column_name = 'deleted_at'
     )
     OR NOT EXISTS (
       SELECT 1
       FROM information_schema.columns
       WHERE table_schema = 'public'
         AND table_name = 'dm_messages'
         AND column_name = 'removed_at'
     )
     OR NOT EXISTS (
       SELECT 1
       FROM information_schema.columns
       WHERE table_schema = 'public'
         AND table_name = 'reports'
         AND column_name = 'reported_message_id'
     )
  THEN
    RAISE EXCEPTION 'STOP: Unexpected direct message schema';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM vault.decrypted_secrets
    WHERE name = 'project_url'
      AND rtrim(decrypted_secret, '/') =
        'https://kkltzygebomopysklaqq.supabase.co'
  ) THEN
    RAISE EXCEPTION 'STOP: Development-only migration';
  END IF;
END;
$guard$;

ALTER TABLE public.dm_messages
ADD COLUMN deleted_at timestamptz;

-- Preserve evidence only when a message was previously
-- reported. This table is inaccessible to app clients.
CREATE TABLE public.dm_deleted_message_evidence (
  message_id uuid PRIMARY KEY
    REFERENCES public.dm_messages(id) ON DELETE CASCADE,
  original_body text NOT NULL,
  original_shared_collection_id uuid,
  retained_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.dm_deleted_message_evidence
ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE
  public.dm_deleted_message_evidence
FROM PUBLIC, anon, authenticated;

GRANT SELECT ON TABLE
  public.dm_deleted_message_evidence
TO service_role;

CREATE FUNCTION public.dm_delete_message(
  p_message_id uuid
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $fn$
DECLARE
  v_user_id uuid := auth.uid();
  v_body text;
  v_shared_collection_id uuid;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT msg.body, msg.shared_collection_id
  INTO v_body, v_shared_collection_id
  FROM public.dm_messages msg
  JOIN public.dm_conversations c
    ON c.id = msg.conversation_id
  WHERE msg.id = p_message_id
    AND msg.sender_id = v_user_id
    AND msg.deleted_at IS NULL
    AND msg.removed_at IS NULL
    AND (
      c.user_low_id = v_user_id
      OR c.user_high_id = v_user_id
    )
  FOR UPDATE OF msg;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Message unavailable';
  END IF;

  -- Keep restricted moderation evidence if the message
  -- has already been reported.
  IF EXISTS (
    SELECT 1
    FROM public.reports r
    WHERE r.reported_message_id = p_message_id
  ) THEN
    INSERT INTO public.dm_deleted_message_evidence (
      message_id,
      original_body,
      original_shared_collection_id
    )
    VALUES (
      p_message_id,
      v_body,
      v_shared_collection_id
    )
    ON CONFLICT (message_id) DO NOTHING;
  END IF;

  -- Remove original content from the participant-visible row.
  UPDATE public.dm_messages
  SET body = 'Message deleted',
      shared_collection_id = NULL,
      deleted_at = clock_timestamp()
  WHERE id = p_message_id;
END;
$fn$;

REVOKE ALL ON FUNCTION
  public.dm_delete_message(uuid)
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION
  public.dm_delete_message(uuid)
TO authenticated;

-- Reuse the existing metadata-only conversation refresh
-- signal; message bodies are not sent through Realtime.
CREATE TRIGGER dm_signal_author_message_deletion
AFTER UPDATE OF deleted_at
ON public.dm_messages
FOR EACH ROW
WHEN (OLD.deleted_at IS DISTINCT FROM NEW.deleted_at)
EXECUTE FUNCTION public.dm_signal_removed_message();

COMMIT;
