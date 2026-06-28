-- Add approval tracking to reports
ALTER TABLE reports
  ADD COLUMN IF NOT EXISTS approved_at   TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS approved_by   UUID REFERENCES profiles(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS notes         TEXT;

-- Extend status to include 'approved'
DO $$
BEGIN
  ALTER TABLE reports DROP CONSTRAINT IF EXISTS reports_status_check;
EXCEPTION WHEN OTHERS THEN NULL;
END $$;

ALTER TABLE reports
  ADD CONSTRAINT reports_status_check
  CHECK (status IN ('generating', 'ready', 'failed', 'approved'));

-- Add updated_at column (was missing)
ALTER TABLE reports
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT now();

CREATE OR REPLACE FUNCTION set_reports_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END; $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger WHERE tgname = 'trg_reports_updated_at'
  ) THEN
    EXECUTE $trig$
      CREATE TRIGGER trg_reports_updated_at
        BEFORE UPDATE ON reports
        FOR EACH ROW EXECUTE FUNCTION set_reports_updated_at()
    $trig$;
  END IF;
END $$;
