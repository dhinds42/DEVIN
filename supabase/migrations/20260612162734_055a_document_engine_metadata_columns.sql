-- Add metadata columns required by Phase 6 Document Engine
ALTER TABLE document_requirements
  ADD COLUMN IF NOT EXISTS benchmark_enabled       BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS scoring_enabled         BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS version_tracking_enabled BOOLEAN NOT NULL DEFAULT false;
