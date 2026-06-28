-- ─── Expand widget_type constraint to include client portal widget types ───────
ALTER TABLE dashboard_widgets DROP CONSTRAINT IF EXISTS dashboard_widgets_widget_type_check;

ALTER TABLE dashboard_widgets ADD CONSTRAINT dashboard_widgets_widget_type_check
  CHECK (widget_type = ANY (ARRAY[
    'stat_card','line_chart','bar_chart','radar_chart','pie_chart',
    'table','list','gauge','score_ring','map','comparison','heatmap',
    -- Client portal widget types
    'assessment_status','tbhi_score','category_scores',
    'documents_required','documents_submitted','missing_documents',
    'payment_status','upcoming_call','report_status',
    'top_risks','top_opportunities','benchmark_position','priorities'
  ]));

-- ─── Seed dashboard_widgets for client role ──────────────────────────────────
INSERT INTO dashboard_widgets (name, widget_type, data_source, query_config, display_config, default_size, refresh_seconds, roles) VALUES
  ('Assessment Status',    'assessment_status',   'assessments',           '{"limit":5,"order":"created_at desc"}',                            '{"showProgress":true,"showScore":true}',             'medium', 300,  ARRAY['client']),
  ('TBHI Overall Score',   'tbhi_score',          'assessments',           '{"field":"overall_tbhi_score","latest":true}',                     '{"showRing":true,"showGrade":true}',                 'medium', 300,  ARRAY['client']),
  ('Category Scores',      'category_scores',     'assessments',           '{"field":"category_scores","latest":true}',                        '{"showBars":true,"showBenchmark":true}',             'large',  600,  ARRAY['client']),
  ('Documents Required',   'documents_required',  'document_requirements', '{"filter":"is_required","applies_to_mode":true}',                  '{"showCount":true}',                                'small',  600,  ARRAY['client']),
  ('Documents Submitted',  'documents_submitted', 'uploaded_documents',    '{"filter":"status","values":["pending","approved","under_review"]}','{"showCount":true,"showProgress":true}',           'small',  300,  ARRAY['client']),
  ('Missing Documents',    'missing_documents',   'document_requirements', '{"compare":"uploaded_documents","showMissing":true}',              '{"showList":true,"highlightRequired":true}',         'medium', 300,  ARRAY['client']),
  ('Payment Status',       'payment_status',      'billing_subscriptions', '{"latest":true}',                                                  '{"showTier":true,"showRenewal":true}',               'small',  3600, ARRAY['client']),
  ('Upcoming Review Call', 'upcoming_call',       'client_meetings',       '{"filter":"upcoming","limit":1}',                                  '{"showDate":true,"showJoinLink":true}',              'small',  300,  ARRAY['client']),
  ('Report Status',        'report_status',       'reports',               '{"limit":3,"order":"created_at desc"}',                            '{"showStatus":true,"showDownload":true}',            'medium', 300,  ARRAY['client']),
  ('Top Risks',            'top_risks',           'recommendation_library','{"severity":"critical,high","limit":3}',                           '{"showSeverity":true,"showActions":true}',           'medium', 600,  ARRAY['client']),
  ('Top Opportunities',    'top_opportunities',   'recommendation_library','{"category":"opportunity","limit":3}',                             '{"showImpact":true,"showActions":true}',             'medium', 600,  ARRAY['client']),
  ('Benchmark Position',   'benchmark_position',  'benchmark_metrics',     '{"limit":5,"show_percentile":true}',                               '{"showBars":true,"showVariance":true}',              'large',  3600, ARRAY['client']),
  ('30-Day Priorities',    'priorities',          'recommendation_library','{"limit":5,"order":"severity desc"}',                              '{"showCategory":true,"showDeadline":true}',          'large',  600,  ARRAY['client']);

-- ─── Seed dashboard_layout for client role ───────────────────────────────────
INSERT INTO dashboard_layouts (name, role, layout, is_default, is_active) VALUES (
  'Client Portal Default',
  'client',
  '[
    {"widget_type":"tbhi_score",          "col":0,"row":0,"w":1,"h":1,"order":1},
    {"widget_type":"assessment_status",   "col":1,"row":0,"w":1,"h":1,"order":2},
    {"widget_type":"payment_status",      "col":2,"row":0,"w":1,"h":1,"order":3},
    {"widget_type":"upcoming_call",       "col":3,"row":0,"w":1,"h":1,"order":4},
    {"widget_type":"category_scores",     "col":0,"row":1,"w":2,"h":1,"order":5},
    {"widget_type":"benchmark_position",  "col":2,"row":1,"w":2,"h":1,"order":6},
    {"widget_type":"documents_required",  "col":0,"row":2,"w":1,"h":1,"order":7},
    {"widget_type":"documents_submitted", "col":1,"row":2,"w":1,"h":1,"order":8},
    {"widget_type":"missing_documents",   "col":2,"row":2,"w":2,"h":1,"order":9},
    {"widget_type":"report_status",       "col":0,"row":3,"w":2,"h":1,"order":10},
    {"widget_type":"top_risks",           "col":0,"row":4,"w":2,"h":1,"order":11},
    {"widget_type":"top_opportunities",   "col":2,"row":4,"w":2,"h":1,"order":12},
    {"widget_type":"priorities",          "col":0,"row":5,"w":4,"h":1,"order":13}
  ]'::jsonb,
  true,
  true
);
