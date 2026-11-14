-- Allow the trusted push notification service to verify
-- mutual-follow eligibility for group invitations.
-- Development only.

BEGIN;

SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '30s';

DO $guard$
BEGIN
  IF to_regclass('public.follows') IS NULL
     OR to_regrole('service_role') IS NULL
     OR to_regclass('vault.decrypted_secrets') IS NULL
  THEN
    RAISE EXCEPTION 'STOP: Expected database objects missing';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM vault.decrypted_secrets
    WHERE name = 'project_url'
      AND rtrim(decrypted_secret, '/') =
        'https://kkltzygebomopysklaqq.supabase.co'
  ) THEN
    RAISE EXCEPTION 'STOP: Development only';
  END IF;
END;
$guard$;

GRANT SELECT ON TABLE public.follows TO service_role;

COMMIT;
