
-- ─── Feature Flags seed ───────────────────────────────────────────────────────
INSERT INTO feature_flags (key, name, description, is_enabled, category, roles, metadata)
VALUES
  ('module_nemt',                       'NEMT Module',                    'Enable Non-Emergency Medical Transportation module and specific NEMT benchmarks, compliance checks, and reports.', false, 'modules', ARRAY['admin','consultant'], '{"icon":"Ambulance","color":"#0891b2"}'),
  ('module_maritime',                   'Maritime Module',                'Enable Maritime / Port Operations module with maritime-specific scoring, benchmarks, and regulatory compliance.', false, 'modules', ARRAY['admin','consultant'], '{"icon":"Ship","color":"#1d4ed8"}'),
  ('module_benchmark_intelligence',     'Benchmark Intelligence Center',  'Enable the full Benchmark Intelligence Center™ including sources, categories, metrics, import, approval, and analytics.', true,  'modules', ARRAY['admin','consultant'], '{"icon":"BarChart3","color":"#059669"}'),
  ('module_monthly_monitoring',         'Monthly Monitoring',             'Enable Monthly Monitoring subscription product and recurring health check workflows.', false, 'modules', ARRAY['admin'], '{"icon":"Activity","color":"#7c3aed"}'),
  ('module_premium_reports',            'Premium Reports',                'Enable Premium Report templates including full TBHI Executive Report, AI-written narratives, and branded PDF export.', true,  'modules', ARRAY['admin','consultant'], '{"icon":"FileText","color":"#b45309"}'),
  ('module_workflow_center',            'Workflow Center',                'Enable Workflow Center™ for automated assessment and data processing workflows.', true,  'modules', ARRAY['admin','consultant'], '{"icon":"Zap","color":"#ea580c"}'),
  ('module_data_quality',               'Data Quality Engine',            'Enable Data Quality Engine for benchmark source validation, scoring, and anomaly detection.', true,  'modules', ARRAY['admin','consultant'], '{"icon":"ShieldCheck","color":"#0369a1"}'),
  ('module_api_gateway',                'API Gateway',                    'Enable API Integration Center for third-party data sync and webhook management.', true,  'modules', ARRAY['admin','consultant'], '{"icon":"Plug","color":"#6d28d9"}'),
  ('module_client_portal',              'Client Portal',                  'Enable the client-facing SaaS portal at /portal.', true,  'modules', ARRAY['admin','consultant'], '{"icon":"Globe","color":"#0284c7"}'),
  ('module_agent_center',               'AI Agent Center',                'Enable AI Agent Center with configurable agents, prompt library, and agent logs.', true,  'modules', ARRAY['admin','consultant'], '{"icon":"Bot","color":"#7c3aed"}'),
  ('ai_grok_benchmark_research',        'Grok Benchmark Research',        'Enable xAI Grok for real-time transportation benchmark research and market intelligence enrichment.', false, 'ai_integrations', ARRAY['admin'], '{"icon":"Globe","color":"#7c3aed","requiresKey":"GROK_API_KEY"}'),
  ('ai_openai_report_writing',          'OpenAI Report Writing',          'Enable GPT-4 for automated TBHI analysis narratives and report section generation.', false, 'ai_integrations', ARRAY['admin'], '{"icon":"Bot","color":"#059669","requiresKey":"OPENAI_API_KEY"}'),
  ('ai_document_extraction',            'AI Document Extraction',         'Enable AI-powered document parsing and data extraction from uploaded PDFs and spreadsheets.', true,  'ai_integrations', ARRAY['admin','consultant'], '{"icon":"Cpu","color":"#0891b2"}'),
  ('integration_api_syncs',             'API Syncs',                      'Enable automatic data synchronization with configured third-party API integrations on schedule.', false, 'integrations', ARRAY['admin'], '{"icon":"RefreshCw","color":"#0369a1"}'),
  ('integration_stripe_payments',       'Stripe Payments',                'Enable Stripe checkout, subscription billing, and invoice management.', false, 'integrations', ARRAY['admin'], '{"icon":"CreditCard","color":"#6d28d9","requiresKey":"STRIPE_SECRET_KEY"}'),
  ('integration_n8n_workflows',         'n8n Automation Workflows',       'Enable n8n webhook triggers for automated notifications, report delivery, and data pipelines.', false, 'integrations', ARRAY['admin'], '{"icon":"Zap","color":"#ea580c","requiresKey":"N8N_WEBHOOK_URL"}'),
  ('integration_nocobase',              'NocoBase Control Center',        'Enable NocoBase integration for backend operations, workflow management, and no-code admin.', false, 'integrations', ARRAY['admin'], '{"icon":"Server","color":"#1d4ed8","requiresKey":"NOCOBASE_API_URL"}'),
  ('platform_demo_mode',                'Demo Mode',                      'Show demo data and simulated workflows. Disables real Stripe charges and external API calls.', true,  'platform', ARRAY['admin'], '{"icon":"Eye","color":"#d97706","dangerous":false}'),
  ('platform_maintenance_mode',         'Maintenance Mode',               'Puts the platform into read-only maintenance mode. All write actions are blocked.', false, 'platform', ARRAY['admin'], '{"icon":"AlertTriangle","color":"#dc2626","dangerous":true}'),
  ('platform_debug_logging',            'Debug Logging',                  'Enable verbose debug logging for edge functions, scoring engine, and API calls.', false, 'platform', ARRAY['admin'], '{"icon":"Terminal","color":"#374151","dangerous":false}'),
  ('platform_new_client_registrations', 'New Client Registrations',       'Allow new clients to register and create accounts via the public registration page.', true,  'platform', ARRAY['admin'], '{"icon":"UserPlus","color":"#059669","dangerous":false}'),
  ('platform_assessment_auto_score',    'Auto-Score on Intake Submit',    'Automatically run the TBHI scoring engine when a client submits their health check intake.', true,  'platform', ARRAY['admin','consultant'], '{"icon":"Cpu","color":"#0891b2","dangerous":false}')
ON CONFLICT (key) DO UPDATE SET
  name       = EXCLUDED.name,
  description= EXCLUDED.description,
  category   = EXCLUDED.category,
  roles      = EXCLUDED.roles,
  metadata   = EXCLUDED.metadata,
  updated_at = now();

-- ─── Module settings seed ─────────────────────────────────────────────────────
INSERT INTO module_settings (module, key, value, description)
VALUES
  ('nemt',      'compliance_framework', '"federal"', 'Compliance framework: federal, state, or custom'),
  ('nemt',      'trip_log_required',    'true',      'Require trip logs to be uploaded for NEMT assessments'),
  ('maritime',  'port_codes_enabled',   'false',     'Enable port code lookup for maritime benchmarks'),
  ('maritime',  'imo_validation',       'false',     'Validate IMO numbers on fleet entries'),
  ('benchmark', 'auto_approve',         'false',     'Auto-approve benchmark data under quality score threshold'),
  ('benchmark', 'min_quality_score',    '70',        'Minimum quality score required for benchmark auto-approval'),
  ('benchmark', 'grok_daily_limit',     '100',       'Max Grok API calls per day for benchmark research'),
  ('reports',   'watermark_enabled',    'true',      'Add TBHI watermark to exported PDFs'),
  ('reports',   'ai_narratives',        'false',     'Use OpenAI to generate narrative report sections'),
  ('reports',   'max_pages',            '50',        'Maximum pages per exported report'),
  ('billing',   'trial_days',           '0',         'Number of free trial days for new subscriptions'),
  ('billing',   'invoice_prefix',       '"TBHI"',    'Prefix for auto-generated invoice numbers'),
  ('billing',   'currency',             '"usd"',     'Default billing currency'),
  ('scoring',   'recalculate_on_save',  'true',      'Recalculate TBHI score when answers are saved'),
  ('scoring',   'benchmark_weight',     '0.3',       'Weight applied to benchmark comparison in final TBHI score'),
  ('scoring',   'minimum_questions',    '20',        'Minimum questions answered before score is computed'),
  ('portal',    'show_score_live',      'true',      'Show live TBHI score preview in client portal'),
  ('portal',    'allow_doc_upload',     'true',      'Allow clients to upload documents through the portal'),
  ('agents',    'max_concurrent',       '3',         'Maximum number of AI agents running concurrently'),
  ('agents',    'timeout_seconds',      '120',       'Agent execution timeout in seconds')
ON CONFLICT (module, key) DO UPDATE SET
  value       = EXCLUDED.value,
  description = EXCLUDED.description;

-- ─── System settings (safe insert) ───────────────────────────────────────────
INSERT INTO system_settings (key, value, description, category, is_public)
VALUES
  ('platform_name',            '"TBHI Master Orchestrator"',           'Platform display name',                           'branding',  true),
  ('platform_tagline',         '"Transportation Business Health Index"','Platform tagline',                               'branding',  true),
  ('support_email',            '"support@tbhi.com"',                    'Support contact email',                           'general',   false),
  ('max_organizations',        '500',                                    'Maximum number of organizations allowed',         'limits',    false),
  ('max_assessments_per_org',  '25',                                     'Maximum assessments per organization',            'limits',    false),
  ('score_version',            '"3.0"',                                  'Current TBHI scoring algorithm version',          'scoring',   true),
  ('benchmark_refresh_days',   '30',                                     'Days between automatic benchmark data refreshes', 'benchmark', false),
  ('session_timeout_minutes',  '60',                                     'User session inactivity timeout in minutes',      'security',  false),
  ('require_2fa_admin',        'false',                                  'Require 2FA for admin accounts',                  'security',  false),
  ('pdf_export_dpi',           '300',                                    'DPI resolution for PDF report exports',           'reports',   false)
ON CONFLICT (key) DO NOTHING;

-- ─── Environment settings (value is JSONB, use JSON strings) ─────────────────
INSERT INTO environment_settings (environment, key, name, value, description, is_secret, is_required, category, status)
VALUES
  ('production', 'SUPABASE_URL',          'Supabase URL',              '"[configured]"',  'Supabase project URL',                                    true,  true,  'supabase',     'set'),
  ('production', 'SUPABASE_ANON_KEY',     'Supabase Anon Key',         '"[configured]"',  'Supabase anonymous/public API key',                       true,  true,  'supabase',     'set'),
  ('production', 'SUPABASE_SERVICE_ROLE', 'Supabase Service Role Key', '"[configured]"',  'Supabase service role key for server-side operations',     true,  true,  'supabase',     'set'),
  ('production', 'STRIPE_SECRET_KEY',     'Stripe Secret Key',         '""',              'Stripe secret API key for checkout and webhooks',         true,  false, 'stripe',       'unset'),
  ('production', 'STRIPE_WEBHOOK_SECRET', 'Stripe Webhook Secret',     '""',              'Stripe webhook signing secret for event verification',    true,  false, 'stripe',       'unset'),
  ('production', 'OPENAI_API_KEY',        'OpenAI API Key',            '""',              'OpenAI API key for GPT-4 report writing and analysis',    true,  false, 'ai',           'unset'),
  ('production', 'GROK_API_KEY',          'Grok (xAI) API Key',        '""',              'xAI Grok API key for benchmark research intelligence',     true,  false, 'ai',           'unset'),
  ('production', 'N8N_WEBHOOK_URL',       'n8n Webhook URL',           '""',              'Base webhook URL for n8n automation workflows',           false, false, 'automation',   'unset'),
  ('production', 'NOCOBASE_API_URL',      'NocoBase API URL',          '""',              'NocoBase instance base URL for backend operations',       false, false, 'integrations', 'unset'),
  ('production', 'NOCOBASE_API_TOKEN',    'NocoBase API Token',        '""',              'NocoBase authentication token for API access',            true,  false, 'integrations', 'unset'),
  ('production', 'SENDGRID_API_KEY',      'SendGrid API Key',          '""',              'SendGrid key for transactional email delivery',           true,  false, 'email',        'unset'),
  ('production', 'RESEND_API_KEY',        'Resend API Key',            '""',              'Resend API key for transactional email delivery',         true,  false, 'email',        'unset'),
  ('production', 'SENTRY_DSN',            'Sentry DSN',                '""',              'Sentry error tracking DSN',                               false, false, 'monitoring',   'unset'),
  ('production', 'GOOGLE_ANALYTICS_ID',   'Google Analytics ID',       '""',              'Google Analytics measurement ID (GA4)',                   false, false, 'analytics',    'unset')
ON CONFLICT (environment, key) DO UPDATE SET
  name        = EXCLUDED.name,
  description = EXCLUDED.description,
  is_required = EXCLUDED.is_required,
  category    = EXCLUDED.category;
