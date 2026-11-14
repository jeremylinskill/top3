-- Message reactions: direct and group conversations.
-- Development-only initial rollout.
BEGIN;

SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '30s';

DO $guard$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM vault.decrypted_secrets
    WHERE name = 'project_url'
      AND rtrim(decrypted_secret, '/') =
          'https://kkltzygebomopysklaqq.supabase.co'
  ) THEN
    RAISE EXCEPTION 'STOP: Development-only migration';
  END IF;

  IF to_regclass('public.dm_messages') IS NULL
    OR to_regclass('public.dm_group_messages') IS NULL
    OR to_regclass('public.dm_message_reactions') IS NOT NULL
    OR to_regprocedure(
      'public.dm_group_can_read_message(uuid,uuid,timestamptz)'
    ) IS NULL
  THEN
    RAISE EXCEPTION 'STOP: Unexpected messaging schema';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM (
      VALUES ('dm_messages'), ('dm_group_messages')
    ) AS t(table_name)
    CROSS JOIN (
      VALUES ('deleted_at'), ('removed_at')
    ) AS c(column_name)
    WHERE NOT EXISTS (
      SELECT 1 FROM information_schema.columns col
      WHERE col.table_schema = 'public'
        AND col.table_name = t.table_name
        AND col.column_name = c.column_name
    )
  ) THEN
    RAISE EXCEPTION 'STOP: Unexpected deletion columns';
  END IF;
END;
$guard$;

CREATE TABLE public.dm_message_reactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  dm_message_id uuid
    REFERENCES public.dm_messages(id) ON DELETE CASCADE,
  group_message_id uuid
    REFERENCES public.dm_group_messages(id) ON DELETE CASCADE,
  user_id uuid NOT NULL
    REFERENCES public.profiles(id) ON DELETE CASCADE,
  emoji text NOT NULL CHECK (
    emoji IN ('👍', '❤️', '😂', '😮', '😢')
  ),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT dm_reactions_one_target CHECK (
    (dm_message_id IS NOT NULL) <>
    (group_message_id IS NOT NULL)
  ),
  CONSTRAINT dm_reactions_unique_direct
    UNIQUE (dm_message_id, user_id),
  CONSTRAINT dm_reactions_unique_group
    UNIQUE (group_message_id, user_id)
);

ALTER TABLE public.dm_message_reactions
ENABLE ROW LEVEL SECURITY;

-- Check the same message visibility rules used by chats.
-- SECURITY DEFINER is needed to inspect blocks in both directions.
CREATE FUNCTION public.dm_reaction_can_view(
  p_dm_message_id uuid,
  p_group_message_id uuid,
  p_reactor_id uuid
)
RETURNS boolean
LANGUAGE plpgsql STABLE SECURITY DEFINER
SET search_path = ''
AS $fn$
DECLARE
  v_viewer uuid := auth.uid();
BEGIN
  IF v_viewer IS NULL THEN
    RETURN false;
  END IF;

  IF p_dm_message_id IS NOT NULL
     AND p_group_message_id IS NULL THEN
    RETURN EXISTS (
      SELECT 1
      FROM public.dm_messages msg
      JOIN public.dm_conversations convo
        ON convo.id = msg.conversation_id
      WHERE msg.id = p_dm_message_id
        AND msg.deleted_at IS NULL
        AND msg.removed_at IS NULL
        AND v_viewer IN (
          convo.user_low_id, convo.user_high_id
        )
        AND p_reactor_id IN (
          convo.user_low_id, convo.user_high_id
        )
        AND NOT EXISTS (
          SELECT 1 FROM public.blocks b
          WHERE (
            b.blocker_id = convo.user_low_id
            AND b.blocked_user_id = convo.user_high_id
          ) OR (
            b.blocker_id = convo.user_high_id
            AND b.blocked_user_id = convo.user_low_id
          )
        )
    );
  END IF;

  IF p_group_message_id IS NOT NULL
     AND p_dm_message_id IS NULL THEN
    RETURN EXISTS (
      SELECT 1
      FROM public.dm_group_messages msg
      WHERE msg.id = p_group_message_id
        AND msg.deleted_at IS NULL
        AND msg.removed_at IS NULL
        AND public.dm_group_can_read_message(
          msg.group_id, msg.sender_id, msg.created_at
        )
        AND NOT EXISTS (
          SELECT 1 FROM public.blocks b
          WHERE (
            b.blocker_id = v_viewer
            AND b.blocked_user_id = p_reactor_id
          ) OR (
            b.blocker_id = p_reactor_id
            AND b.blocked_user_id = v_viewer
          )
        )
    );
  END IF;

  RETURN false;
END;
$fn$;

REVOKE ALL ON FUNCTION
  public.dm_reaction_can_view(uuid,uuid,uuid)
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION
  public.dm_reaction_can_view(uuid,uuid,uuid)
TO authenticated;

CREATE POLICY dm_reactions_participant_select
ON public.dm_message_reactions
FOR SELECT TO authenticated
USING (
  public.dm_reaction_can_view(
    dm_message_id, group_message_id, user_id
  )
);

REVOKE ALL ON TABLE public.dm_message_reactions
FROM PUBLIC, anon, authenticated;

GRANT SELECT ON TABLE public.dm_message_reactions
TO authenticated;

-- All client writes use a guarded RPC, never direct table writes.
-- NULL removes a reaction; otherwise a reaction is set or replaced.
CREATE FUNCTION public.dm_set_message_reaction(
  p_message_id uuid,
  p_group boolean,
  p_reaction text
)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = ''
AS $fn$
DECLARE
  v_user uuid := auth.uid();
BEGIN
  IF v_user IS NULL
     OR p_message_id IS NULL
     OR p_group IS NULL THEN
    RAISE EXCEPTION 'Message unavailable';
  END IF;

  IF p_reaction IS NOT NULL
     AND p_reaction NOT IN ('👍', '❤️', '😂', '😮', '😢') THEN
    RAISE EXCEPTION 'Invalid reaction';
  END IF;

  -- Lock the parent message so deletion cannot race a reaction.
  IF p_group THEN
    PERFORM 1 FROM public.dm_group_messages
    WHERE id = p_message_id FOR SHARE;
  ELSE
    PERFORM 1 FROM public.dm_messages
    WHERE id = p_message_id FOR SHARE;
  END IF;

  IF NOT FOUND OR NOT public.dm_reaction_can_view(
    CASE WHEN p_group THEN NULL ELSE p_message_id END,
    CASE WHEN p_group THEN p_message_id ELSE NULL END,
    v_user
  ) THEN
    RAISE EXCEPTION 'Message unavailable';
  END IF;

  IF p_reaction IS NULL THEN
    DELETE FROM public.dm_message_reactions r
    WHERE r.user_id = v_user
      AND (
        (NOT p_group AND r.dm_message_id = p_message_id)
        OR (p_group AND r.group_message_id = p_message_id)
      );
  ELSIF p_group THEN
    INSERT INTO public.dm_message_reactions (
      group_message_id, user_id, emoji
    ) VALUES (
      p_message_id, v_user, p_reaction
    )
    ON CONFLICT (group_message_id, user_id)
    DO UPDATE SET emoji = EXCLUDED.emoji,
                  updated_at = now();
  ELSE
    INSERT INTO public.dm_message_reactions (
      dm_message_id, user_id, emoji
    ) VALUES (
      p_message_id, v_user, p_reaction
    )
    ON CONFLICT (dm_message_id, user_id)
    DO UPDATE SET emoji = EXCLUDED.emoji,
                  updated_at = now();
  END IF;
END;
$fn$;

REVOKE ALL ON FUNCTION
  public.dm_set_message_reaction(uuid,boolean,text)
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION
  public.dm_set_message_reaction(uuid,boolean,text)
TO authenticated;

-- Automatically clear reactions when a message is soft-deleted.
CREATE FUNCTION public.dm_clear_deleted_message_reactions()
RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = ''
AS $fn$
BEGIN
  IF (
    NEW.deleted_at IS NOT NULL
    OR NEW.removed_at IS NOT NULL
  ) AND (
    OLD.deleted_at IS NULL
    AND OLD.removed_at IS NULL
  ) THEN
    IF TG_TABLE_NAME = 'dm_messages' THEN
      DELETE FROM public.dm_message_reactions
      WHERE dm_message_id = NEW.id;
    ELSE
      DELETE FROM public.dm_message_reactions
      WHERE group_message_id = NEW.id;
    END IF;
  END IF;
  RETURN NEW;
END;
$fn$;

REVOKE ALL ON FUNCTION
  public.dm_clear_deleted_message_reactions()
FROM PUBLIC, anon, authenticated;

CREATE TRIGGER dm_clear_direct_reactions_on_delete
AFTER UPDATE OF deleted_at, removed_at
ON public.dm_messages
FOR EACH ROW
EXECUTE FUNCTION public.dm_clear_deleted_message_reactions();

CREATE TRIGGER dm_clear_group_reactions_on_delete
AFTER UPDATE OF deleted_at, removed_at
ON public.dm_group_messages
FOR EACH ROW
EXECUTE FUNCTION public.dm_clear_deleted_message_reactions();

-- Realtime publication intentionally deferred.
-- Postgres Changes DELETE events bypass RLS filtering.
-- Use authorized private broadcasts for reaction synchronization.

COMMIT;
