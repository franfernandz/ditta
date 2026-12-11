-- Create store_subscriptions table
CREATE TABLE IF NOT EXISTS public.store_subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  store_id UUID NOT NULL REFERENCES public.stores(id) ON DELETE RESTRICT,

  plan_interval TEXT NOT NULL CHECK (plan_interval IN ('monthly', 'annual')),

  amount_ars INTEGER NOT NULL CHECK (amount_ars > 0),

  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'authorized', 'paused', 'cancelled', 'revoked')),

  mp_preapproval_id TEXT UNIQUE,
  payer_email TEXT,

  started_at TIMESTAMPTZ,
  next_payment_date TIMESTAMPTZ,
  cancelled_at TIMESTAMPTZ,

  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Create unique index for one current subscription per store
CREATE UNIQUE INDEX store_subscriptions_one_current_per_store
  ON public.store_subscriptions (store_id)
  WHERE status IN ('pending', 'authorized', 'paused');

-- Create index for subscription history
CREATE INDEX store_subscriptions_store_history
  ON public.store_subscriptions (store_id, created_at DESC);