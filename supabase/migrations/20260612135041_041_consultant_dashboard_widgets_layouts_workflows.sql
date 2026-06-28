-- Expand widget_type check constraint to include consultant widget types
ALTER TABLE dashboard_widgets DROP CONSTRAINT IF EXISTS dashboard_widgets_widget_type_check;
ALTER TABLE dashboard_widgets ADD CONSTRAINT dashboard_widgets_widget_type_check CHECK (
  widget_type = ANY (ARRAY[
    'stat_card','line_chart','bar_chart','radar_chart','pie_chart','table','list',
    'gauge','score_ring','map','comparison','heatmap',
    'assessment_status','tbhi_score','category_scores',
    'documents_required','documents_submitted','missing_documents',
    'payment_status','upcoming_call','report_status',
    'top_risks','top_opportunities','benchmark_position','priorities',
    'new_assessments','paid_assessments','intake_review',
    'missing_documents_queue','ai_findings_review','benchmark_comparison_review',
    'risk_heat_map','reports_ready','report_approval_queue',
    'high_risk_clients','benchmark_import_queue','api_health','ai_usage_dashboard'
  ])
);

-- Seed consultant dashboard widgets
INSERT INTO dashboard_widgets (id, name, widget_type, roles, data_source, query_config, display_config, default_size, refresh_seconds, is_active)
VALUES
  ('f1000001-0001-0000-0000-000000000001', 'New Assessments',             'new_assessments',             ARRAY['consultant','admin'], 'assessments',         '{"status":"draft","days_back":30}',     '{"color":"primary","icon":"clipboard"}',    'medium', 60,  true),
  ('f1000001-0001-0000-0000-000000000002', 'Paid Assessments',            'paid_assessments',            ARRAY['consultant','admin'], 'assessments',         '{"status":"paid"}',                    '{"color":"success","icon":"credit-card"}',  'medium', 60,  true),
  ('f1000001-0001-0000-0000-000000000003', 'Intake Review',               'intake_review',               ARRAY['consultant','admin'], 'assessments',         '{"status":"intake_submitted"}',         '{"color":"warning","icon":"inbox"}',        'medium', 60,  true),
  ('f1000001-0001-0000-0000-000000000004', 'Missing Documents',           'missing_documents_queue',     ARRAY['consultant','admin'], 'document_submissions','{"has_missing":true}',                 '{"color":"error","icon":"file-x"}',         'medium', 120, true),
  ('f1000001-0001-0000-0000-000000000005', 'AI Findings Review',          'ai_findings_review',          ARRAY['consultant','admin'], 'ai_interactions',     '{"status":"pending_review"}',           '{"color":"primary","icon":"sparkles"}',     'large',  60,  true),
  ('f1000001-0001-0000-0000-000000000006', 'Benchmark Comparison Review', 'benchmark_comparison_review', ARRAY['consultant','admin'], 'benchmark_submissions','{"status":"pending_review"}',          '{"color":"primary","icon":"bar-chart"}',    'large',  120, true),
  ('f1000001-0001-0000-0000-000000000007', 'Risk Heat Map',               'risk_heat_map',               ARRAY['consultant','admin'], 'risk_assessments',    '{"active_only":true}',                 '{"color":"error","icon":"grid"}',           'large',  300, true),
  ('f1000001-0001-0000-0000-000000000008', 'Reports Ready for Review',    'reports_ready',               ARRAY['consultant','admin'], 'reports',             '{"status":"draft"}',                   '{"color":"warning","icon":"file-text"}',    'medium', 60,  true),
  ('f1000001-0001-0000-0000-000000000009', 'Report Approval Queue',       'report_approval_queue',       ARRAY['consultant','admin'], 'reports',             '{"status":"pending_approval"}',         '{"color":"success","icon":"check-circle"}', 'medium', 60,  true),
  ('f1000001-0001-0000-0000-000000000010', 'High-Risk Clients',           'high_risk_clients',           ARRAY['consultant','admin'], 'clients',             '{"score_below":50}',                   '{"color":"error","icon":"alert-triangle"}', 'large',  300, true),
  ('f1000001-0001-0000-0000-000000000011', 'Benchmark Import Queue',      'benchmark_import_queue',      ARRAY['consultant','admin'], 'benchmark_imports',   '{"status":"pending"}',                 '{"color":"primary","icon":"upload"}',       'medium', 120, true),
  ('f1000001-0001-0000-0000-000000000012', 'API Health Dashboard',        'api_health',                  ARRAY['consultant','admin'], 'api_integrations',    '{"check_health":true}',                '{"color":"success","icon":"activity"}',     'medium', 30,  true),
  ('f1000001-0001-0000-0000-000000000013', 'AI Usage Dashboard',          'ai_usage_dashboard',          ARRAY['consultant','admin'], 'ai_interactions',     '{"aggregate":true}',                   '{"color":"primary","icon":"cpu"}',          'large',  300, true)
ON CONFLICT (id) DO NOTHING;

-- Seed consultant default dashboard layout
INSERT INTO dashboard_layouts (id, name, role, is_default, layout, is_active)
VALUES (
  'f2000001-0001-0000-0000-000000000001',
  'Consultant Default',
  'consultant',
  true,
  '[
    {"widget_type":"new_assessments","col":0,"row":0,"w":1,"h":1,"order":1},
    {"widget_type":"paid_assessments","col":1,"row":0,"w":1,"h":1,"order":2},
    {"widget_type":"intake_review","col":2,"row":0,"w":1,"h":1,"order":3},
    {"widget_type":"missing_documents_queue","col":0,"row":1,"w":1,"h":1,"order":4},
    {"widget_type":"reports_ready","col":1,"row":1,"w":1,"h":1,"order":5},
    {"widget_type":"report_approval_queue","col":2,"row":1,"w":1,"h":1,"order":6},
    {"widget_type":"ai_findings_review","col":0,"row":2,"w":2,"h":1,"order":7},
    {"widget_type":"benchmark_comparison_review","col":2,"row":2,"w":1,"h":1,"order":8},
    {"widget_type":"high_risk_clients","col":0,"row":3,"w":2,"h":1,"order":9},
    {"widget_type":"risk_heat_map","col":2,"row":3,"w":1,"h":1,"order":10},
    {"widget_type":"benchmark_import_queue","col":0,"row":4,"w":1,"h":1,"order":11},
    {"widget_type":"api_health","col":1,"row":4,"w":1,"h":1,"order":12},
    {"widget_type":"ai_usage_dashboard","col":2,"row":4,"w":1,"h":1,"order":13}
  ]'::jsonb,
  true
)
ON CONFLICT (id) DO NOTHING;

-- Seed consultant workflow definitions (trigger_type: webhook/schedule/manual/event)
INSERT INTO workflow_definitions (id, name, slug, category, description, trigger_type, trigger_config, workflow_json, is_active, is_template, version)
VALUES
  (
    'f3000001-0001-0000-0000-000000000001',
    'Assessment Intake Review',
    'assessment-intake-review',
    'assessment',
    'Full consultant review cycle for a newly submitted assessment intake',
    'manual',
    '{"roles":["consultant","admin"]}',
    '{"steps":[
      {"name":"Verify Payment","action":"check_payment_status","config":{"required":true}},
      {"name":"Review Intake Form","action":"review_intake","config":{}},
      {"name":"Request Missing Docs","action":"send_document_request","config":{"auto_detect":true}},
      {"name":"Assign Consultant","action":"assign_consultant","config":{"notify":true}},
      {"name":"Schedule Kickoff Call","action":"schedule_call","config":{"within_days":3}}
    ]}'::jsonb,
    true, true, 1
  ),
  (
    'f3000001-0001-0000-0000-000000000002',
    'AI Document Extraction',
    'ai-document-extraction',
    'ai',
    'Run AI extraction on uploaded documents and queue findings for review',
    'event',
    '{"trigger_on":"document_upload","roles":["consultant","admin"]}',
    '{"steps":[
      {"name":"Validate File Types","action":"validate_documents","config":{"accepted_formats":["pdf","xlsx","docx"]}},
      {"name":"Run AI Extraction","action":"ai_extract","config":{"model":"gpt-4o","confidence_threshold":0.8}},
      {"name":"Map to Metrics","action":"map_metrics","config":{"schema":"tbhi_v1"}},
      {"name":"Flag Low Confidence","action":"flag_review","config":{"below_threshold":0.8}},
      {"name":"Queue for Review","action":"queue_ai_review","config":{"notify_consultant":true}}
    ]}'::jsonb,
    true, true, 1
  ),
  (
    'f3000001-0001-0000-0000-000000000003',
    'TBHI Report Generation',
    'tbhi-report-generation',
    'reporting',
    'Generate, review, and deliver the TBHI Health Index report to client',
    'manual',
    '{"roles":["consultant","admin"]}',
    '{"steps":[
      {"name":"Calculate TBHI Score","action":"calculate_tbhi","config":{"include_benchmarks":true}},
      {"name":"Generate Report Draft","action":"generate_report","config":{"template":"tbhi_full"}},
      {"name":"Consultant QA Review","action":"consultant_review","config":{"checklist":true}},
      {"name":"Client Approval","action":"send_for_approval","config":{"deadline_days":5}},
      {"name":"Deliver Final Report","action":"deliver_report","config":{"channels":["email","portal"]}}
    ]}'::jsonb,
    true, true, 1
  ),
  (
    'f3000001-0001-0000-0000-000000000004',
    'Risk Analysis Pipeline',
    'risk-analysis-pipeline',
    'risk',
    'Identify, score, and communicate high-risk findings across all assessment categories',
    'event',
    '{"trigger_on":"assessment_complete","roles":["consultant","admin"]}',
    '{"steps":[
      {"name":"Aggregate Risk Signals","action":"aggregate_risks","config":{"categories":"all"}},
      {"name":"Score Risk Severity","action":"score_risks","config":{"matrix":"5x5"}},
      {"name":"Generate Heat Map","action":"generate_heatmap","config":{"format":"interactive"}},
      {"name":"Flag High-Risk Clients","action":"flag_clients","config":{"threshold":50}},
      {"name":"Notify Stakeholders","action":"send_alerts","config":{"recipients":["consultant","admin"]}}
    ]}'::jsonb,
    true, true, 1
  ),
  (
    'f3000001-0001-0000-0000-000000000005',
    'Benchmark Import & Processing',
    'benchmark-import-processing',
    'benchmark',
    'Import, validate, and publish industry benchmark data for comparison analysis',
    'manual',
    '{"roles":["consultant","admin"]}',
    '{"steps":[
      {"name":"Upload Benchmark File","action":"upload_file","config":{"accepted_formats":["xlsx","csv"]}},
      {"name":"Validate Schema","action":"validate_schema","config":{"schema":"benchmark_v2"}},
      {"name":"Normalize Data","action":"normalize","config":{"transport_modes":"all"}},
      {"name":"Calculate Percentiles","action":"calculate_percentiles","config":{"segments":["p25","p50","p75","p90"]}},
      {"name":"Publish to Portal","action":"publish","config":{"notify_clients":true}}
    ]}'::jsonb,
    true, true, 1
  ),
  (
    'f3000001-0001-0000-0000-000000000006',
    'Action Plan Creation',
    'action-plan-creation',
    'reporting',
    'Build a prioritized action plan from TBHI findings and benchmark gaps',
    'manual',
    '{"roles":["consultant","admin"]}',
    '{"steps":[
      {"name":"Extract Improvement Areas","action":"extract_gaps","config":{"min_gap":10}},
      {"name":"Prioritize by Impact","action":"prioritize","config":{"method":"impact_effort"}},
      {"name":"Draft Action Items","action":"draft_actions","config":{"ai_assist":true}},
      {"name":"Set Milestones","action":"set_milestones","config":{"default_weeks":12}},
      {"name":"Deliver to Client","action":"deliver_plan","config":{"channels":["portal"]}}
    ]}'::jsonb,
    true, true, 1
  )
ON CONFLICT (id) DO NOTHING;
