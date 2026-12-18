ALTER TABLE public.push_subscriptions ADD COLUMN IF NOT EXISTS is_active boolean NOT NULL DEFAULT false;
