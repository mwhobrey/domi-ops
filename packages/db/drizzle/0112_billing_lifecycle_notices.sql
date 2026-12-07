CREATE TABLE billing_lifecycle_notices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  household_id uuid NOT NULL REFERENCES households(id) ON DELETE CASCADE,
  owner_user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  subscription_id text NOT NULL,
  kind text NOT NULL,
  anchor_at timestamptz NOT NULL,
  sent_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT billing_lifecycle_notice_delivery UNIQUE (household_id, owner_user_id, subscription_id, kind, anchor_at)
);
ALTER TABLE billing_lifecycle_notices ENABLE ROW LEVEL SECURITY;
CREATE POLICY billing_notices_operator ON billing_lifecycle_notices FOR ALL
  USING (current_setting('app.system_access', true) = 'true')
  WITH CHECK (current_setting('app.system_access', true) = 'true');
