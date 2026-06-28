-- ─── uploaded_documents ──────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS uploaded_documents (
  id                    uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id       uuid REFERENCES organizations(id) ON DELETE CASCADE,
  assessment_id         uuid REFERENCES assessments(id) ON DELETE SET NULL,
  requirement_id        uuid REFERENCES document_requirements(id) ON DELETE SET NULL,
  profile_id            uuid REFERENCES profiles(id) ON DELETE SET NULL,
  file_name             text NOT NULL,
  file_path             text NOT NULL,
  file_size_bytes       bigint,
  mime_type             text,
  status                text NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending','under_review','approved','rejected')),
  rejection_reason      text,
  reviewed_by           uuid REFERENCES profiles(id) ON DELETE SET NULL,
  reviewed_at           timestamptz,
  expires_at            timestamptz,
  metadata              jsonb DEFAULT '{}',
  created_at            timestamptz DEFAULT now(),
  updated_at            timestamptz DEFAULT now()
);

ALTER TABLE uploaded_documents ENABLE ROW LEVEL SECURITY;

CREATE POLICY "ud_select" ON uploaded_documents FOR SELECT TO authenticated
  USING (organization_id IN (SELECT organization_id FROM profiles WHERE id = auth.uid()));
CREATE POLICY "ud_insert" ON uploaded_documents FOR INSERT TO authenticated
  WITH CHECK (profile_id = auth.uid());
CREATE POLICY "ud_update" ON uploaded_documents FOR UPDATE TO authenticated
  USING (profile_id = auth.uid() OR (SELECT role FROM profiles WHERE id = auth.uid()) IN ('admin','consultant'))
  WITH CHECK (profile_id = auth.uid() OR (SELECT role FROM profiles WHERE id = auth.uid()) IN ('admin','consultant'));
CREATE POLICY "ud_delete" ON uploaded_documents FOR DELETE TO authenticated
  USING (profile_id = auth.uid());

CREATE TRIGGER set_uploaded_documents_updated_at BEFORE UPDATE ON uploaded_documents
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ─── payment_products ────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS payment_products (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  stripe_price_id text,
  name            text NOT NULL,
  description     text,
  price_cents     integer NOT NULL DEFAULT 0,
  currency        text NOT NULL DEFAULT 'usd',
  billing_cycle   text CHECK (billing_cycle IN ('monthly','annual','one_time')),
  tier            text CHECK (tier IN ('starter','professional','enterprise','custom')),
  features        jsonb DEFAULT '[]',
  limits          jsonb DEFAULT '{}',
  is_active       boolean DEFAULT true,
  is_featured     boolean DEFAULT false,
  sort_order      integer DEFAULT 0,
  created_at      timestamptz DEFAULT now(),
  updated_at      timestamptz DEFAULT now()
);

ALTER TABLE payment_products ENABLE ROW LEVEL SECURITY;

CREATE POLICY "pp_select" ON payment_products FOR SELECT TO authenticated USING (true);
CREATE POLICY "pp_insert" ON payment_products FOR INSERT TO authenticated
  WITH CHECK ((SELECT role FROM profiles WHERE id = auth.uid()) = 'admin');
CREATE POLICY "pp_update" ON payment_products FOR UPDATE TO authenticated
  USING ((SELECT role FROM profiles WHERE id = auth.uid()) = 'admin')
  WITH CHECK ((SELECT role FROM profiles WHERE id = auth.uid()) = 'admin');
CREATE POLICY "pp_delete" ON payment_products FOR DELETE TO authenticated
  USING ((SELECT role FROM profiles WHERE id = auth.uid()) = 'admin');

CREATE TRIGGER set_payment_products_updated_at BEFORE UPDATE ON payment_products
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();
