-- Expand widget_type CHECK constraint to include all Phase 7 consultant widget types
ALTER TABLE dashboard_widgets DROP CONSTRAINT IF EXISTS dashboard_widgets_widget_type_check;

ALTER TABLE dashboard_widgets ADD CONSTRAINT dashboard_widgets_widget_type_check
CHECK (widget_type = ANY (ARRAY[
  -- Generic display types
  'stat_card','line_chart','bar_chart','radar_chart','pie_chart','table',
  'list','gauge','score_ring','map','comparison','heatmap',
  -- Client portal widgets
  'assessment_status','tbhi_score','category_scores',
  'documents_required','documents_submitted','missing_documents',
  'payment_status','upcoming_call','report_status',
  'top_risks','top_opportunities','benchmark_position','priorities',
  -- Consultant widgets (existing)
  'new_assessments','paid_assessments','intake_review',
  'missing_documents_queue','ai_findings_review','benchmark_comparison_review',
  'risk_heat_map','reports_ready','report_approval_queue','high_risk_clients',
  'benchmark_import_queue','api_health','ai_usage_dashboard',
  -- Consultant widgets (Phase 7 additions)
  'assessments_in_progress','completed_assessments_widget',
  'documents_ready_for_review','ai_extraction_status',
  'benchmark_pending_approvals','benchmark_freshness_alerts',
  'ai_agent_health','released_reports',
  'compliance_risk_alerts','financial_risk_alerts',
  'workflow_status_dashboard'
]));
