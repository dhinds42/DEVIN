-- Sprint 8: Performance indexes for high-frequency query paths
-- All indexes use IF NOT EXISTS to be safely re-runnable.

-- ── profiles ──────────────────────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_profiles_user_id_perf
  ON profiles(user_id)
  WHERE user_id IS NOT NULL;

-- ── assessments ───────────────────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_assessments_organization_id_created
  ON assessments(organization_id, created_at DESC);

-- ── tbhi_scores ───────────────────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_tbhi_scores_assessment_status
  ON tbhi_scores(assessment_id, status, created_at DESC);

-- ── uploaded_documents ────────────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_uploaded_documents_org_assessment
  ON uploaded_documents(organization_id, assessment_id, created_at DESC);

-- ── assessment_answers ────────────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_assessment_answers_assessment_id
  ON assessment_answers(assessment_id);

-- ── benchmark_history ─────────────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_benchmark_history_metric_year
  ON benchmark_history(metric_id, period_year DESC, period_quarter DESC);

CREATE INDEX IF NOT EXISTS idx_benchmark_history_source_year
  ON benchmark_history(source_id, period_year DESC);

-- ── benchmark_metrics ─────────────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_benchmark_metrics_category_sort
  ON benchmark_metrics(benchmark_category_id, sort_order);

-- ── payment_intents ───────────────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_payment_intents_org_status
  ON payment_intents(organization_id, status)
  WHERE organization_id IS NOT NULL;

-- ── stripe_webhook_events ─────────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_stripe_webhook_events_event_id
  ON stripe_webhook_events(stripe_event_id);

-- ── question_bank ─────────────────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_question_bank_active_section_sort
  ON question_bank(is_active, section_id, sort_order)
  WHERE is_active = true;

-- ── document_requirements ────────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_document_requirements_active_sort
  ON document_requirements(is_active, sort_order)
  WHERE is_active = true;

-- ── indicator_dictionary (status only — no sort_order column) ────────────────
CREATE INDEX IF NOT EXISTS idx_indicator_dictionary_status
  ON indicator_dictionary(status);

-- ── server_logs ───────────────────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_server_logs_created_at_desc
  ON server_logs(created_at DESC);

CREATE INDEX IF NOT EXISTS idx_server_logs_severity_created
  ON server_logs(severity, created_at DESC);
