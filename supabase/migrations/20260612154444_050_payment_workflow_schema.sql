
-- ── 1. Expand billing_products with missing fields ───────────────────────────
ALTER TABLE billing_products
  ADD COLUMN IF NOT EXISTS stripe_product_id TEXT,
  ADD COLUMN IF NOT EXISTS product_name       TEXT,
  ADD COLUMN IF NOT EXISTS billing_type       TEXT NOT NULL DEFAULT 'one_time',
  ADD COLUMN IF NOT EXISTS included_features  JSONB NOT NULL DEFAULT '[]',
  ADD COLUMN IF NOT EXISTS highlight_badge    TEXT,
  ADD COLUMN IF NOT EXISTS assessment_limit   INT,
  ADD COLUMN IF NOT EXISTS monitoring_months  INT,
  ADD COLUMN IF NOT EXISTS tier               TEXT;

-- Backfill billing_type from product_type
UPDATE billing_products SET billing_type = CASE WHEN product_type = 'subscription' THEN 'monthly' ELSE 'one_time' END
WHERE billing_type = 'one_time';

-- Backfill product_name from name
UPDATE billing_products SET product_name = name WHERE product_name IS NULL;

-- ── 2. Create payment_intents table ─────────────────────────────────────────
CREATE TABLE IF NOT EXISTS payment_intents (
  id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id         UUID REFERENCES organizations(id) ON DELETE SET NULL,
  profile_id              UUID REFERENCES profiles(id) ON DELETE SET NULL,
  product_id              UUID NOT NULL REFERENCES billing_products(id),
  stripe_payment_intent_id TEXT,
  stripe_checkout_session_id TEXT,
  stripe_customer_id      TEXT,
  amount_cents            INT NOT NULL,
  currency                TEXT NOT NULL DEFAULT 'usd',
  status                  TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending','processing','succeeded','failed','cancelled','refunded')),
  metadata                JSONB NOT NULL DEFAULT '{}',
  assessment_id           UUID REFERENCES assessments(id) ON DELETE SET NULL,
  portal_unlocked_at      TIMESTAMPTZ,
  consultant_notified_at  TIMESTAMPTZ,
  error_message           TEXT,
  created_at              TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at              TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_pi_org ON payment_intents(organization_id);
CREATE INDEX IF NOT EXISTS idx_pi_status ON payment_intents(status);
CREATE INDEX IF NOT EXISTS idx_pi_product ON payment_intents(product_id);

ALTER TABLE payment_intents ENABLE ROW LEVEL SECURITY;

CREATE POLICY "select_own_pi" ON payment_intents FOR SELECT
  TO authenticated USING (auth.uid() = profile_id OR organization_id IN (
    SELECT organization_id FROM profiles WHERE id = auth.uid()
  ));
CREATE POLICY "insert_own_pi" ON payment_intents FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = profile_id);
CREATE POLICY "update_own_pi" ON payment_intents FOR UPDATE
  TO authenticated USING (auth.uid() = profile_id) WITH CHECK (auth.uid() = profile_id);
CREATE POLICY "delete_own_pi" ON payment_intents FOR DELETE
  TO authenticated USING (auth.uid() = profile_id);

-- ── 3. Consultant notifications table ───────────────────────────────────────
CREATE TABLE IF NOT EXISTS consultant_notifications (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE,
  notification_type TEXT NOT NULL DEFAULT 'payment_received',
  title           TEXT NOT NULL,
  body            TEXT,
  metadata        JSONB NOT NULL DEFAULT '{}',
  is_read         BOOLEAN NOT NULL DEFAULT false,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_cn_org ON consultant_notifications(organization_id);
CREATE INDEX IF NOT EXISTS idx_cn_read ON consultant_notifications(is_read);

ALTER TABLE consultant_notifications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "select_cn" ON consultant_notifications FOR SELECT TO authenticated USING (true);
CREATE POLICY "insert_cn" ON consultant_notifications FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "update_cn" ON consultant_notifications FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "delete_cn" ON consultant_notifications FOR DELETE TO authenticated USING (true);

-- ── 4. Auto-update trigger for payment_intents ───────────────────────────────
CREATE OR REPLACE FUNCTION trg_set_updated_at_payment_intents()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END;
$$;

DROP TRIGGER IF EXISTS set_updated_at_payment_intents ON payment_intents;
CREATE TRIGGER set_updated_at_payment_intents
  BEFORE UPDATE ON payment_intents
  FOR EACH ROW EXECUTE FUNCTION trg_set_updated_at_payment_intents();
