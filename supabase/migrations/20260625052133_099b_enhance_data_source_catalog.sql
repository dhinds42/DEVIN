-- Enhance data_source_catalog with new fields required by Phase 23
ALTER TABLE data_source_catalog
  ADD COLUMN IF NOT EXISTS source_group        text,
  ADD COLUMN IF NOT EXISTS api_endpoint        text,
  ADD COLUMN IF NOT EXISTS api_key_required    boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS ingestion_method    text CHECK (ingestion_method IN ('api_pull','file_upload','manual','scrape','webhook','sftp')),
  ADD COLUMN IF NOT EXISTS tbhi_use_case       text,
  ADD COLUMN IF NOT EXISTS source_priority     integer DEFAULT 5 CHECK (source_priority BETWEEN 1 AND 10),
  ADD COLUMN IF NOT EXISTS mode_coverage       text[],
  ADD COLUMN IF NOT EXISTS geographic_coverage text;
