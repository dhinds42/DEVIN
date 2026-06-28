-- Phase 7: Seed missing consultant dashboard widgets + update layout

INSERT INTO dashboard_widgets (name, widget_type, data_source, query_config, display_config, default_size, refresh_seconds, roles, is_active)
VALUES
-- Assessment Management (missing)
(
  'Assessments In Progress',
  'assessments_in_progress',
  'assessments',
  '{"filter": {"status": "in_progress"}, "select": ["id","company_name","overall_score","updated_at","transportation_mode"]}',
  '{"icon": "Activity", "color": "primary", "group": "Assessment Management"}',
  'medium', 60, ARRAY['consultant','admin'], true
),
(
  'Completed Assessments',
  'completed_assessments_widget',
  'assessments',
  '{"filter": {"status": ["completed","reviewed"]}, "select": ["id","company_name","overall_score","completed_at"]}',
  '{"icon": "CheckCircle2", "color": "success", "group": "Assessment Management"}',
  'medium', 120, ARRAY['consultant','admin'], true
),
-- Document Management (missing)
(
  'Documents Ready for Review',
  'documents_ready_for_review',
  'documents',
  '{"filter": {"status": "active", "review_status": "pending"}, "select": ["id","file_name","document_type","created_at"]}',
  '{"icon": "FileCheck", "color": "primary", "group": "Document Management"}',
  'medium', 60, ARRAY['consultant','admin'], true
),
(
  'AI Extraction Status',
  'ai_extraction_status',
  'documents',
  '{"filter": {"ai_status": ["processing","pending"]}, "select": ["id","file_name","ai_status","document_type"]}',
  '{"icon": "Cpu", "color": "primary", "group": "Document Management"}',
  'medium', 30, ARRAY['consultant','admin'], true
),
-- Benchmark Management (missing)
(
  'Benchmark Pending Approvals',
  'benchmark_pending_approvals',
  'benchmark_submissions',
  '{"filter": {"status": "pending_approval"}, "select": ["id","metric_key","transportation_mode","created_at"]}',
  '{"icon": "ClipboardCheck", "color": "warning", "group": "Benchmark Management"}',
  'medium', 60, ARRAY['consultant','admin'], true
),
(
  'Benchmark Freshness Alerts',
  'benchmark_freshness_alerts',
  'benchmark_data',
  '{"stale_days": 90, "select": ["id","metric_key","transportation_mode","updated_at"]}',
  '{"icon": "AlertCircle", "color": "warning", "group": "Benchmark Management"}',
  'medium', 300, ARRAY['consultant','admin'], true
),
-- AI Management (missing)
(
  'AI Agent Health',
  'ai_agent_health',
  'ai_agents',
  '{"select": ["id","name","status","last_run_at","success_rate"], "limit": 10}',
  '{"icon": "Zap", "color": "primary", "group": "AI Management"}',
  'large', 60, ARRAY['consultant','admin'], true
),
-- Reporting (missing)
(
  'Released Reports',
  'released_reports',
  'reports',
  '{"filter": {"status": "released"}, "select": ["id","title","organization_id","approved_at","transportation_mode"]}',
  '{"icon": "Send", "color": "success", "group": "Reporting"}',
  'medium', 120, ARRAY['consultant','admin'], true
),
-- Risk Monitoring (missing)
(
  'Compliance Risk Alerts',
  'compliance_risk_alerts',
  'assessment_findings',
  '{"filter": {"category": "compliance", "severity": ["critical","high"]}, "select": ["id","organization_id","title","severity"]}',
  '{"icon": "ShieldAlert", "color": "error", "group": "Risk Monitoring"}',
  'medium', 60, ARRAY['consultant','admin'], true
),
(
  'Financial Risk Alerts',
  'financial_risk_alerts',
  'assessment_findings',
  '{"filter": {"category": "financial_health", "severity": ["critical","high"]}, "select": ["id","organization_id","title","severity"]}',
  '{"icon": "TrendingDown", "color": "error", "group": "Risk Monitoring"}',
  'medium', 60, ARRAY['consultant','admin'], true
),
-- Operations (missing)
(
  'Workflow Status Dashboard',
  'workflow_status_dashboard',
  'workflow_runs',
  '{"select": ["id","workflow_name","status","started_at","completed_at","error_message"], "limit": 10}',
  '{"icon": "GitBranch", "color": "primary", "group": "Operations"}',
  'large', 30, ARRAY['consultant','admin'], true
)
ON CONFLICT DO NOTHING;

-- Update consultant default layout with full sectioned widget list
UPDATE dashboard_layouts
SET layout = jsonb_build_object(
  'sections', jsonb_build_array(
    jsonb_build_object('title', 'Assessment Management', 'cols', 3, 'widgets', jsonb_build_array(
      'new_assessments','paid_assessments','assessments_in_progress','completed_assessments_widget','intake_review'
    )),
    jsonb_build_object('title', 'Document Management', 'cols', 3, 'widgets', jsonb_build_array(
      'missing_documents_queue','documents_ready_for_review','ai_extraction_status'
    )),
    jsonb_build_object('title', 'Benchmark Management', 'cols', 3, 'widgets', jsonb_build_array(
      'benchmark_import_queue','benchmark_pending_approvals','benchmark_freshness_alerts','benchmark_comparison_review'
    )),
    jsonb_build_object('title', 'AI Management', 'cols', 3, 'widgets', jsonb_build_array(
      'ai_findings_review','ai_usage_dashboard','ai_agent_health'
    )),
    jsonb_build_object('title', 'Reporting', 'cols', 3, 'widgets', jsonb_build_array(
      'reports_ready','report_approval_queue','released_reports'
    )),
    jsonb_build_object('title', 'Risk Monitoring', 'cols', 3, 'widgets', jsonb_build_array(
      'high_risk_clients','risk_heat_map','compliance_risk_alerts','financial_risk_alerts'
    )),
    jsonb_build_object('title', 'Operations', 'cols', 2, 'widgets', jsonb_build_array(
      'api_health','workflow_status_dashboard'
    ))
  )
)
WHERE role = 'consultant' AND is_default = true;
