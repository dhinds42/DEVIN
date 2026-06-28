-- Sprint 4: Stripe idempotency + payment audit logging

-- Deduplicate Stripe webhook events by event ID
CREATE TABLE IF NOT EXISTS stripe_webhook_events (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  stripe_event_id text NOT NULL UNIQUE,
  event_type      text NOT NULL,
  processed_at    timestamptz NOT NULL DEFAULT now(),
  status          text NOT NULL DEFAULT 'processed' CHECK (status IN ('processed', 'failed', 'skipped')),
  error_message   text,
  created_at      timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE stripe_webhook_events ENABLE ROW LEVEL SECURITY;

-- Only service role can read/write webhook events (edge function uses service role key)
CREATE POLICY "service_role_all_stripe_webhook_events"
ON stripe_webhook_events FOR ALL
TO service_role
USING (true)
WITH CHECK (true);

CREATE INDEX IF NOT EXISTS idx_stripe_webhook_events_event_id ON stripe_webhook_events (stripe_event_id);
CREATE INDEX IF NOT EXISTS idx_stripe_webhook_events_processed_at ON stripe_webhook_events (processed_at DESC);

-- Payment audit log — immutable append-only audit trail for all payment events
CREATE TABLE IF NOT EXISTS payment_audit_logs (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid REFERENCES organizations(id) ON DELETE SET NULL,
  user_id         uuid,
  stripe_event_id text,
  event_type      text NOT NULL,
  action          text NOT NULL,
  payment_intent_id uuid REFERENCES payment_intents(id) ON DELETE SET NULL,
  stripe_object_id text,
  result          text NOT NULL CHECK (result IN ('success', 'failure', 'skipped', 'duplicate')),
  error_message   text,
  metadata        jsonb DEFAULT '{}',
  created_at      timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE payment_audit_logs ENABLE ROW LEVEL SECURITY;

-- Staff can read audit logs; service role can write
CREATE POLICY "staff_read_payment_audit_logs"
ON payment_audit_logs FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM profiles
    WHERE user_id = auth.uid()
    AND role IN ('admin', 'staff', 'consultant')
  )
);

CREATE POLICY "service_role_insert_payment_audit_logs"
ON payment_audit_logs FOR INSERT
TO service_role
WITH CHECK (true);

CREATE INDEX IF NOT EXISTS idx_payment_audit_logs_org ON payment_audit_logs (organization_id);
CREATE INDEX IF NOT EXISTS idx_payment_audit_logs_stripe_event ON payment_audit_logs (stripe_event_id);
CREATE INDEX IF NOT EXISTS idx_payment_audit_logs_created ON payment_audit_logs (created_at DESC);
