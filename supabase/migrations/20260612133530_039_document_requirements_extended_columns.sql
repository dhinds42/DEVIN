-- Add new columns to document_requirements
ALTER TABLE document_requirements
  ADD COLUMN IF NOT EXISTS document_category    TEXT NOT NULL DEFAULT 'General',
  ADD COLUMN IF NOT EXISTS assessment_type      TEXT NOT NULL DEFAULT 'health_check',
  ADD COLUMN IF NOT EXISTS transportation_mode  TEXT NOT NULL DEFAULT 'all',
  ADD COLUMN IF NOT EXISTS review_frequency     TEXT,
  ADD COLUMN IF NOT EXISTS ai_extraction_enabled BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS related_metric       TEXT;
