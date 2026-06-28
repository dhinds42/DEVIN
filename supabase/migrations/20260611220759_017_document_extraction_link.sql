-- Link benchmark_import_jobs to the source document
ALTER TABLE benchmark_import_jobs
  ADD COLUMN IF NOT EXISTS document_id UUID REFERENCES documents(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_bimport_document_id ON benchmark_import_jobs(document_id)
  WHERE document_id IS NOT NULL;

-- Track per-document extraction state
ALTER TABLE documents
  ADD COLUMN IF NOT EXISTS last_extraction_job_id UUID REFERENCES benchmark_import_jobs(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS extraction_metrics_count INTEGER DEFAULT 0;
