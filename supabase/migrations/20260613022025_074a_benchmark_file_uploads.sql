
-- benchmark_file_uploads table
CREATE TABLE IF NOT EXISTS benchmark_file_uploads (
  id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  source_id           uuid REFERENCES benchmark_sources(id) ON DELETE SET NULL,
  source_name         text NOT NULL,
  report_name         text NOT NULL,
  report_year         integer,
  transportation_mode text,
  file_type           text NOT NULL CHECK (file_type IN ('pdf','xlsx','csv','docx','json','xml')),
  file_url            text,
  storage_bucket      text NOT NULL,
  storage_path        text NOT NULL,
  upload_status       text NOT NULL DEFAULT 'pending' CHECK (upload_status IN ('pending','uploading','uploaded','failed')),
  extraction_status   text NOT NULL DEFAULT 'pending' CHECK (extraction_status IN ('pending','processing','extracted','failed','skipped')),
  review_status       text NOT NULL DEFAULT 'pending' CHECK (review_status IN ('pending','in_review','approved','rejected')),
  uploaded_by         text,
  uploaded_at         timestamptz NOT NULL DEFAULT now(),
  notes               text,
  file_size_bytes     bigint,
  extraction_error    text,
  extracted_records   integer,
  created_at          timestamptz NOT NULL DEFAULT now(),
  updated_at          timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE benchmark_file_uploads ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  CREATE POLICY "admin_all_benchmark_file_uploads" ON benchmark_file_uploads
    FOR ALL TO authenticated
    USING (EXISTS (SELECT 1 FROM profiles WHERE profiles.user_id = auth.uid() AND profiles.role = 'admin'))
    WITH CHECK (EXISTS (SELECT 1 FROM profiles WHERE profiles.user_id = auth.uid() AND profiles.role = 'admin'));
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE POLICY "consultant_read_benchmark_file_uploads" ON benchmark_file_uploads
    FOR SELECT TO authenticated
    USING (EXISTS (SELECT 1 FROM profiles WHERE profiles.user_id = auth.uid() AND profiles.role IN ('consultant','admin')));
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE POLICY "consultant_insert_benchmark_file_uploads" ON benchmark_file_uploads
    FOR INSERT TO authenticated
    WITH CHECK (EXISTS (SELECT 1 FROM profiles WHERE profiles.user_id = auth.uid() AND profiles.role IN ('consultant','admin')));
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Seed a few representative rows
INSERT INTO benchmark_file_uploads
  (source_name, report_name, report_year, transportation_mode, file_type, storage_bucket, storage_path, upload_status, extraction_status, review_status, uploaded_by, notes)
SELECT t.source_name, t.report_name, t.report_year, t.transportation_mode, t.file_type, t.storage_bucket, t.storage_path, t.upload_status, t.extraction_status, t.review_status, t.uploaded_by, t.notes
FROM (VALUES
  ('ATRI', 'ATRI Operational Cost Study 2024', 2024, 'truckload', 'pdf',
   'benchmark-source-files', 'atri/2024/atri_operational_cost_study_2024.pdf',
   'uploaded', 'extracted', 'approved', 'admin', 'Annual trucking cost benchmarks'),
  ('CSCMP', 'State of Logistics Report 2024', 2024, 'multimodal', 'pdf',
   'benchmark-source-files', 'cscmp/2024/state_of_logistics_2024.pdf',
   'uploaded', 'extracted', 'in_review', 'admin', 'Broad logistics cost & performance data'),
  ('DAT Freight', 'DAT Rate Benchmarks Q4 2024', 2024, 'truckload', 'xlsx',
   'benchmark-source-files', 'dat/2024/dat_rate_benchmarks_q4_2024.xlsx',
   'uploaded', 'processing', 'pending', 'admin', 'Spot and contract rate data'),
  ('IANA', 'Intermodal Market Trends 2024', 2024, 'intermodal', 'pdf',
   'benchmark-source-files', 'iana/2024/iana_intermodal_trends_2024.pdf',
   'uploaded', 'pending', 'pending', 'admin', 'Intermodal volume and rate trends'),
  ('FreightWaves', 'SONAR Export Q3 2024', 2024, 'truckload', 'csv',
   'benchmark-source-files', 'freightwaves/2024/sonar_export_q3_2024.csv',
   'uploaded', 'failed', 'rejected', 'admin', 'Extraction failed: malformed column headers'),
  ('Internal', 'Client Survey Results 2024', 2024, 'ltl', 'xlsx',
   'client-uploaded-files', 'internal/2024/client_survey_results_2024.xlsx',
   'uploaded', 'extracted', 'approved', 'consultant', 'Aggregated client operating metrics')
) AS t(source_name, report_name, report_year, transportation_mode, file_type, storage_bucket, storage_path, upload_status, extraction_status, review_status, uploaded_by, notes)
WHERE NOT EXISTS (SELECT 1 FROM benchmark_file_uploads WHERE source_name = t.source_name AND report_name = t.report_name);
