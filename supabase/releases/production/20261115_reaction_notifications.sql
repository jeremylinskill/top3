-- Top 3 Production Reaction Notifications
-- Single transaction. Does not change existing release switches.
-- Apply only through the verified Production SQL Editor.
-- Reconcile migration history after successful execution.
BEGIN;
-- Development-only reaction notifications: in-app activity + guarded push.
-- Push delivery uses the existing notifications INSERT webhook. Changing a
-- reaction updates its in-app notification; removing it cascades that row.
SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '30s';

DO $guard$
BEGIN
  -- Verify the existing Production webhook and reject Development.
  IF to_regclass('public.dm_group_release_control') IS NULL
     OR NOT EXISTS (
       SELECT 1 FROM pg_trigger t
       WHERE t.tgrelid = 'public.notifications'::regclass
         AND t.tgname = 'send_push_notification'
         AND t.tgenabled = 'O'
         AND position(
           'https://nxtowcheatxouypzqkzc.supabase.co/functions/v1/send-push-notification'
           in pg_get_triggerdef(t.oid)
         ) > 0
     )
     OR EXISTS (
       SELECT 1 FROM vault.decrypted_secrets
       WHERE name = 'project_url'
         AND rtrim(decrypted_secret, '/') =
           'https://kkltzygebomopysklaqq.supabase.co'
     ) THEN
    RAISE EXCEPTION 'STOP: Verified Top 3 Production database required';
  END IF;
  IF to_regclass('public.dm_message_reactions') IS NULL
     OR to_regclass('public.dm_messages') IS NULL
     OR to_regclass('public.dm_group_messages') IS NULL
     OR to_regclass('public.dm_group_members') IS NULL
     OR to_regclass('public.notifications') IS NULL
     OR to_regprocedure('public.dm_set_message_reaction(uuid,boolean,text)') IS NULL
     OR to_regclass('public.dm_reaction_push_preferences') IS NOT NULL
     OR EXISTS (
       SELECT 1 FROM information_schema.columns
       WHERE table_schema='public' AND table_name='notifications'
         AND column_name='dm_reaction_id'
     )
  THEN
    RAISE EXCEPTION 'STOP: Unexpected notification or reaction schema';
  END IF;
  IF (SELECT count(*) FROM pg_constraint
      WHERE conrelid='public.notifications'::regclass
        AND conname='notifications_type_check' AND contype='c' AND convalidated) <> 1
     OR (SELECT count(*) FROM pg_trigger
         WHERE tgrelid='public.notifications'::regclass
           AND tgname='send_push_notification' AND tgenabled='O') <> 1
  THEN
    RAISE EXCEPTION 'STOP: Expected notification constraint or push trigger missing';
  END IF;
END;
$guard$;

CREATE TABLE public.dm_reaction_push_preferences (
  user_id uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  enabled boolean NOT NULL DEFAULT true,
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.dm_reaction_push_preferences ENABLE ROW LEVEL SECURITY;
CREATE POLICY dm_reaction_push_preferences_read
  ON public.dm_reaction_push_preferences FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()));
CREATE POLICY dm_reaction_push_preferences_insert
  ON public.dm_reaction_push_preferences FOR INSERT TO authenticated
  WITH CHECK (user_id = (SELECT auth.uid()));
CREATE POLICY dm_reaction_push_preferences_update
  ON public.dm_reaction_push_preferences FOR UPDATE TO authenticated
  USING (user_id = (SELECT auth.uid()))
  WITH CHECK (user_id = (SELECT auth.uid()));
REVOKE ALL ON public.dm_reaction_push_preferences FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON public.dm_reaction_push_preferences TO authenticated;

ALTER TABLE public.notifications
  ADD COLUMN dm_reaction_id uuid
    REFERENCES public.dm_message_reactions(id) ON DELETE CASCADE,
  ADD COLUMN reaction_message_id uuid,
  ADD COLUMN reaction_conversation_id uuid,
  ADD COLUMN reaction_is_group boolean,
  ADD COLUMN reaction_emoji text;

ALTER TABLE public.notifications DROP CONSTRAINT notifications_type_check;
ALTER TABLE public.notifications ADD CONSTRAINT notifications_type_check
  CHECK (type IN (
    'like','comment','comment_reply','comment_like','follow',
    'follow_request_accepted','announcement','top3_request',
    'top3_request_fulfilled','message_reaction'
  ));
ALTER TABLE public.notifications
  ADD CONSTRAINT notifications_reaction_shape_check CHECK (
    (type = 'message_reaction'
       AND dm_reaction_id IS NOT NULL
       AND reaction_message_id IS NOT NULL
       AND reaction_conversation_id IS NOT NULL
       AND reaction_is_group IS NOT NULL
       AND reaction_emoji IS NOT NULL
       AND reaction_emoji IN ('👍','❤️','😂','😮','😢'))
    OR
    (type <> 'message_reaction'
       AND dm_reaction_id IS NULL
       AND reaction_message_id IS NULL
       AND reaction_conversation_id IS NULL
       AND reaction_is_group IS NULL
       AND reaction_emoji IS NULL)
  );
CREATE UNIQUE INDEX notifications_unique_dm_reaction
  ON public.notifications(dm_reaction_id)
  WHERE dm_reaction_id IS NOT NULL;

CREATE FUNCTION public.dm_notify_message_reaction()
RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = ''
AS $fn$
DECLARE
  v_recipient uuid;
  v_conversation uuid;
  v_message uuid;
  v_group boolean;
  v_created timestamptz;
BEGIN
  -- Existing reaction updates only change in-app copy; the INSERT-only push
  -- trigger will never fire again for a changed emoji.
  IF TG_OP = 'UPDATE' THEN
    IF NEW.emoji IS DISTINCT FROM OLD.emoji THEN
      UPDATE public.notifications
        SET reaction_emoji = NEW.emoji
      WHERE dm_reaction_id = NEW.id AND type = 'message_reaction';
    END IF;
    RETURN NEW;
  END IF;

  v_group := NEW.group_message_id IS NOT NULL;
  IF v_group THEN
    SELECT msg.sender_id, msg.group_id, msg.id, msg.created_at
      INTO v_recipient, v_conversation, v_message, v_created
    FROM public.dm_group_messages msg
    WHERE msg.id = NEW.group_message_id
      AND msg.deleted_at IS NULL AND msg.removed_at IS NULL;
  ELSE
    SELECT msg.sender_id, msg.conversation_id, msg.id, msg.created_at
      INTO v_recipient, v_conversation, v_message, v_created
    FROM public.dm_messages msg
    WHERE msg.id = NEW.dm_message_id
      AND msg.deleted_at IS NULL AND msg.removed_at IS NULL;
  END IF;

  IF v_recipient IS NULL OR v_recipient = NEW.user_id THEN
    RETURN NEW;
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.blocks b
    WHERE (b.blocker_id = v_recipient AND b.blocked_user_id = NEW.user_id)
       OR (b.blocker_id = NEW.user_id AND b.blocked_user_id = v_recipient)
  ) THEN
    RETURN NEW;
  END IF;

  IF v_group THEN
    -- A departed recipient must not receive activity from this group.
    IF NOT EXISTS (
      SELECT 1 FROM public.dm_group_members m
      WHERE m.group_id = v_conversation AND m.user_id = v_recipient
        AND m.status = 'accepted' AND m.joined_at <= v_created
    ) THEN
      RETURN NEW;
    END IF;
  END IF;

  INSERT INTO public.notifications (
    recipient_user_id, actor_user_id, type,
    dm_reaction_id, reaction_message_id, reaction_conversation_id,
    reaction_is_group, reaction_emoji
  ) VALUES (
    v_recipient, NEW.user_id, 'message_reaction',
    NEW.id, v_message, v_conversation, v_group, NEW.emoji
  )
  ON CONFLICT (dm_reaction_id) WHERE dm_reaction_id IS NOT NULL DO NOTHING;

  RETURN NEW;
END;
$fn$;
REVOKE ALL ON FUNCTION public.dm_notify_message_reaction()
  FROM PUBLIC, anon, authenticated;
CREATE TRIGGER dm_message_reaction_notify
AFTER INSERT OR UPDATE OF emoji ON public.dm_message_reactions
FOR EACH ROW EXECUTE FUNCTION public.dm_notify_message_reaction();

-- SECURITY INVOKER preserves message RLS when retrieving a group message
-- near the deep-linked target, including older messages outside the latest 50.
CREATE FUNCTION public.dm_group_messages_from(
  p_group_id uuid, p_message_id uuid, p_limit integer DEFAULT 50
)
RETURNS SETOF public.dm_group_messages
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = ''
AS $fn$
  SELECT msg.*
  FROM public.dm_group_messages AS msg
  JOIN public.dm_group_messages AS target
    ON target.id = p_message_id AND target.group_id = p_group_id
  WHERE msg.group_id = p_group_id
    AND (msg.created_at, msg.id) >= (target.created_at, target.id)
  ORDER BY msg.created_at, msg.id
  LIMIT LEAST(GREATEST(COALESCE(p_limit, 50), 1), 100);
$fn$;
REVOKE ALL ON FUNCTION public.dm_group_messages_from(uuid,uuid,integer)
  FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.dm_group_messages_from(uuid,uuid,integer)
  TO authenticated;

-- Development-only: allow the trusted push service to verify
-- persisted reaction notifications and their access permissions.
SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '30s';

DO $guard$
BEGIN
  -- Verify the existing Production webhook and reject Development.
  IF to_regclass('public.dm_group_release_control') IS NULL
     OR NOT EXISTS (
       SELECT 1 FROM pg_trigger t
       WHERE t.tgrelid = 'public.notifications'::regclass
         AND t.tgname = 'send_push_notification'
         AND t.tgenabled = 'O'
         AND position(
           'https://nxtowcheatxouypzqkzc.supabase.co/functions/v1/send-push-notification'
           in pg_get_triggerdef(t.oid)
         ) > 0
     )
     OR EXISTS (
       SELECT 1 FROM vault.decrypted_secrets
       WHERE name = 'project_url'
         AND rtrim(decrypted_secret, '/') =
           'https://kkltzygebomopysklaqq.supabase.co'
     ) THEN
    RAISE EXCEPTION 'STOP: Verified Top 3 Production database required';
  END IF;

  IF to_regrole('service_role') IS NULL THEN
    RAISE EXCEPTION 'STOP: service_role unavailable';
  END IF;
END;
$guard$;

GRANT USAGE ON SCHEMA public TO service_role;

GRANT SELECT ON TABLE
  public.notifications,
  public.dm_message_reactions,
  public.dm_reaction_push_preferences,
  public.dm_messages,
  public.dm_group_messages,
  public.dm_group_members,
  public.dm_conversations,
  public.blocks,
  public.push_tokens,
  public.profiles
TO service_role;

NOTIFY pgrst, 'reload schema';

COMMIT;
