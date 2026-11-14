-- Development-only: allow the trusted push service to verify
-- persisted reaction notifications and their access permissions.
BEGIN;
SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '30s';

DO $guard$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM vault.decrypted_secrets
    WHERE name = 'project_url'
      AND rtrim(decrypted_secret, '/') =
        'https://kkltzygebomopysklaqq.supabase.co'
  ) THEN
    RAISE EXCEPTION 'STOP: Development project required';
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
