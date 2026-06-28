-- ── source_library: master registry of all TBHI source publications ──────────
CREATE TABLE IF NOT EXISTS source_library (
  source_library_id     uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  source_name           text NOT NULL,
  source_group          text NOT NULL CHECK (source_group IN (
    'ATRI Research Reports',
    'ExxonMobil Land Fuels White Paper',
    'Transportation Data Sources Master Reference',
    'Fuel Benchmark Source References',
    'Production UX / QA Checklists',
    'Software Validation / Senior Development Checklists'
  )),
  publisher             text,
  source_type           text CHECK (source_type IN (
    'research_report','white_paper','government_database','api','survey',
    'market_data','checklist','manual_entry','client_data','calculated'
  )),
  transportation_mode   text,
  benchmark_category    text,
  file_type             text CHECK (file_type IN ('pdf','xlsx','csv','json','docx','api','html','other')),
  storage_bucket        text,
  storage_path          text,
  source_year           integer,
  update_frequency      text CHECK (update_frequency IN ('annual','quarterly','monthly','weekly','daily','on_demand','one_time')),
  extraction_priority   integer DEFAULT 5 CHECK (extraction_priority BETWEEN 1 AND 10),
  confidence_score      numeric(4,2) DEFAULT 7.0 CHECK (confidence_score BETWEEN 0 AND 10),
  active_status         boolean NOT NULL DEFAULT true,
  notes                 text,
  created_at            timestamptz NOT NULL DEFAULT now(),
  updated_at            timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE source_library ENABLE ROW LEVEL SECURITY;
CREATE POLICY "select_source_library" ON source_library FOR SELECT TO authenticated USING (true);
CREATE POLICY "insert_source_library" ON source_library FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "update_source_library" ON source_library FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "delete_source_library" ON source_library FOR DELETE TO authenticated USING (true);

CREATE INDEX idx_source_library_group       ON source_library(source_group);
CREATE INDEX idx_source_library_category    ON source_library(benchmark_category);
CREATE INDEX idx_source_library_mode        ON source_library(transportation_mode);

-- ── source_file_registry: individual files linked to source_library entries ──
CREATE TABLE IF NOT EXISTS source_file_registry (
  file_id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  source_library_id      uuid REFERENCES source_library(source_library_id) ON DELETE SET NULL,
  file_name              text NOT NULL,
  file_type              text CHECK (file_type IN ('pdf','xlsx','csv','json','docx','api','html','other')),
  report_title           text,
  report_year            integer,
  publisher              text,
  transportation_mode    text,
  source_category        text,
  storage_path           text,
  extraction_template_id uuid,
  review_status          text NOT NULL DEFAULT 'pending'
    CHECK (review_status IN ('pending','in_review','approved','rejected','extracted')),
  uploaded_at            timestamptz NOT NULL DEFAULT now(),
  created_at             timestamptz NOT NULL DEFAULT now(),
  updated_at             timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE source_file_registry ENABLE ROW LEVEL SECURITY;
CREATE POLICY "select_source_file_registry" ON source_file_registry FOR SELECT TO authenticated USING (true);
CREATE POLICY "insert_source_file_registry" ON source_file_registry FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "update_source_file_registry" ON source_file_registry FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "delete_source_file_registry" ON source_file_registry FOR DELETE TO authenticated USING (true);

CREATE INDEX idx_sfr_source_library_id ON source_file_registry(source_library_id);
CREATE INDEX idx_sfr_review_status     ON source_file_registry(review_status);
