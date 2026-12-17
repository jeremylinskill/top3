-- ONLY run in the disposable request fixture database. Never in Supabase.
CREATE TABLE public.notification_campaigns (
  status text NOT NULL, category_id text, destination_kind text, option_id text,
  CONSTRAINT notification_campaigns_destination_check CHECK (true)
);
