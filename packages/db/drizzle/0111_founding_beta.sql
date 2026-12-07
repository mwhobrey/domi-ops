ALTER TABLE household_subscriptions ADD COLUMN IF NOT EXISTS scheduled_cancel_at timestamptz;
ALTER TABLE household_subscriptions ADD COLUMN IF NOT EXISTS read_only_since timestamptz;

CREATE TABLE billing_beta_admissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code_hash varchar(64) NOT NULL UNIQUE CHECK (code_hash ~ '^[a-f0-9]{64}$'),
  approved_email_hash varchar(64) NOT NULL CHECK (approved_email_hash ~ '^[a-f0-9]{64}$'),
  expires_at timestamptz NOT NULL,
  reserved_principal_key text,
  checkout_intent_id uuid UNIQUE,
  household_id uuid UNIQUE REFERENCES households(id) ON DELETE CASCADE,
  stripe_subscription_id text UNIQUE,
  redeemed_at timestamptz,
  trial_started_at timestamptz,
  trial_ends_at timestamptz,
  feedback_completed_at timestamptz,
  converted_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE billing_beta_admissions ENABLE ROW LEVEL SECURITY;
CREATE POLICY beta_operator_access ON billing_beta_admissions FOR ALL
  USING (current_setting('app.system_access', true) = 'true')
  WITH CHECK (current_setting('app.system_access', true) = 'true');

CREATE TABLE billing_keep_intents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  household_id uuid NOT NULL REFERENCES households(id) ON DELETE CASCADE,
  owner_user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  prior_subscription_id text NOT NULL,
  plan text NOT NULL CHECK (plan IN ('monthly', 'annual')),
  price_id text NOT NULL,
  amount integer NOT NULL CHECK (amount IN (1200, 12000)),
  currency text NOT NULL DEFAULT 'usd' CHECK (currency = 'usd'),
  first_charge_at timestamptz NOT NULL,
  mode text NOT NULL CHECK (mode IN ('setup', 'subscription')),
  expires_at timestamptz NOT NULL,
  confirmed_at timestamptz,
  stripe_session_id text UNIQUE,
  completed_at timestamptz,
  needs_review boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX billing_keep_one_confirmed_attempt ON billing_keep_intents(household_id, prior_subscription_id)
  WHERE confirmed_at IS NOT NULL AND completed_at IS NULL AND NOT needs_review;
ALTER TABLE billing_keep_intents ENABLE ROW LEVEL SECURITY;
CREATE POLICY keep_household_access ON billing_keep_intents FOR ALL
  USING (household_id = NULLIF(current_setting('app.current_household_id', true), '')::uuid OR current_setting('app.system_access', true) = 'true')
  WITH CHECK (household_id = NULLIF(current_setting('app.current_household_id', true), '')::uuid OR current_setting('app.system_access', true) = 'true');
