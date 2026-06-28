-- Phase 26: Seed QA checklist requirements

INSERT INTO qa_checklists (checklist_name, checklist_category, requirement_text, owner_role, critical_flag) VALUES

-- Landing Page
('Hero CTA visible above fold',         'Landing Page', 'Primary CTA button is visible without scrolling on 1280px viewport', 'developer', true),
('No placeholder images',               'Landing Page', 'No Lorem Ipsum, placeholder images, or dummy text visible', 'developer', true),
('Logo links to home',                  'Landing Page', 'Logo click navigates to / root route', 'developer', false),
('Page title is set',                   'Landing Page', 'HTML <title> tag is not empty or default "Vite App"', 'developer', false),

-- Navigation
('All sidebar links resolve',           'Navigation', 'Every sidebar NavLink renders a real page, not blank/404', 'developer', true),
('Active route highlighted',            'Navigation', 'Current route has visual active state in sidebar', 'developer', false),
('Mobile hamburger toggles sidebar',    'Navigation', 'Hamburger button opens/closes sidebar on <768px viewport', 'developer', true),
('Sign out clears session',             'Navigation', 'Sign Out button redirects to /login and clears auth state', 'developer', true),
('Protected routes redirect anon',      'Navigation', 'Unauthenticated users cannot access /dashboard, /benchmarks, etc.', 'developer', true),

-- Mobile Responsiveness
('Dashboard readable on 375px',         'Mobile Responsiveness', 'Dashboard cards stack properly on 375px iPhone SE viewport', 'developer', true),
('Tables scroll horizontally',          'Mobile Responsiveness', 'Wide data tables use overflow-x-auto and do not overflow page', 'developer', true),
('Modals fill screen on mobile',        'Mobile Responsiveness', 'Modal dialogs are full-width or near-full-width on mobile', 'developer', false),
('Forms do not overflow',               'Mobile Responsiveness', 'Form fields stay within viewport on 375px screens', 'developer', true),
('Font sizes remain readable',          'Mobile Responsiveness', 'Minimum font size 14px on mobile for body text', 'developer', false),

-- Accessibility
('All images have alt text',            'Accessibility', 'Every <img> tag has a non-empty alt attribute', 'developer', true),
('Interactive elements keyboard navigable', 'Accessibility', 'All buttons, links, and form controls are reachable via Tab', 'developer', true),
('Focus indicators visible',            'Accessibility', 'Focused elements have visible focus ring (not outline:none)', 'developer', true),
('No positive tabindex values',         'Accessibility', 'No element has tabindex > 0 (disrupts natural focus order)', 'developer', false),
('ARIA labels on icon-only buttons',    'Accessibility', 'Buttons with only icon content have aria-label', 'developer', true),

-- WCAG 2.2 AA
('Text contrast ratio 4.5:1 minimum',  'WCAG 2.2 AA', 'Normal text has minimum 4.5:1 contrast ratio against background', 'developer', true),
('Large text contrast ratio 3:1',       'WCAG 2.2 AA', 'Text 18px+ or bold 14px+ has minimum 3:1 contrast ratio', 'developer', true),
('No color as sole information carrier','WCAG 2.2 AA', 'Status conveyed by color also has text label or icon', 'developer', true),
('Error messages identify field',       'WCAG 2.2 AA', 'Form error messages reference which field has the error', 'developer', true),
('Reflow at 400% zoom',                 'WCAG 2.2 AA', 'Content reflows at 400% zoom without horizontal scrolling', 'developer', false),

-- Forms
('All inputs have visible labels',      'Forms', 'No input field relies solely on placeholder as label', 'developer', true),
('Required fields marked',              'Forms', 'Required fields have visual indicator (asterisk or label)', 'developer', true),
('Submit shows loading state',          'Forms', 'Submit button shows spinner or "saving" state during async operation', 'developer', false),
('Form errors display inline',          'Forms', 'Validation errors appear near the relevant field, not only toast', 'developer', true),
('Success state confirmed',             'Forms', 'Successful form submission shows confirmation message or redirect', 'developer', true),

-- Dashboards
('All stat cards show real data',       'Dashboards', 'No stat card shows placeholder 0 or "N/A" when data exists', 'developer', true),
('Empty state shown when no data',      'Dashboards', 'Empty state component shown when tables/lists have 0 records', 'developer', false),
('Refresh buttons work',                'Dashboards', 'All Refresh buttons trigger data reload without page refresh', 'developer', false),
('Loading spinner on data fetch',       'Dashboards', 'Loading state shown while async data is fetched', 'developer', false),

-- Tables
('Column headers labeled',              'Tables', 'All table columns have visible header text', 'developer', true),
('Empty table has message',             'Tables', 'Tables show "No results" or empty state when 0 rows returned', 'developer', false),
('Sortable columns work',               'Tables', 'Columns marked as sortable respond to click and re-sort data', 'developer', false),
('Row actions do not overflow',         'Tables', 'Action buttons in table rows do not clip outside viewport', 'developer', false),

-- Charts
('Charts have accessible labels',       'Charts', 'Chart axes and legends have text labels, not just colors', 'developer', true),
('Charts render on empty data',         'Charts', 'Chart components handle empty/null data without crashing', 'developer', true),
('Chart tooltips readable',             'Charts', 'Hover tooltips show formatted values with units', 'developer', false),

-- Performance
('LCP under 2.5s on fast 3G',          'Performance', 'Largest Contentful Paint under 2.5 seconds on simulated fast 3G', 'developer', false),
('No layout shift on load',             'Performance', 'Cumulative Layout Shift (CLS) score under 0.1', 'developer', false),
('Bundle size under 3MB gzip',          'Performance', 'Total JS bundle gzip size under 3MB', 'developer', false),

-- Error States
('Network error shows message',         'Error States', 'Failed API calls display error message, not blank screen', 'developer', true),
('404 page exists',                     'Error States', '404/not-found route renders a meaningful error page', 'developer', true),
('Auth error redirects to login',       'Error States', 'Expired session redirects user to /login with message', 'developer', true),

-- Security Pages
('RBAC blocks unauthorized views',      'Security Pages', 'Admin-only pages return 403/redirect for non-admin users', 'developer', true),
('API keys not visible in UI',          'Security Pages', 'API key values are masked by default (shown only on explicit reveal)', 'developer', true),
('Audit log page accessible admin only','Security Pages', 'Audit log page is accessible only by admin role', 'developer', true),

-- Admin Views
('User management CRUD works',          'Admin Views', 'Admins can create, update, and deactivate user accounts', 'developer', true),
('Configuration saves persist',         'Admin Views', 'Config dashboard changes persist after page reload', 'developer', true),

-- Report Pages
('Report renders without crash',        'Report Pages', 'All report template types render without JavaScript errors', 'developer', true),
('PDF export works',                    'Report Pages', 'PDF export/download produces a valid non-empty file', 'developer', false),
('Report viewer loads sections',        'Report Pages', 'All report sections visible in report viewer', 'developer', true)
;

-- Seed performance thresholds
INSERT INTO performance_thresholds (module_name, operation_name, target_ms, critical_ms, description) VALUES
  ('Scoring Engine',      'formula_calculation',  200,   1000,  'Single formula calculation under normal load'),
  ('Scoring Engine',      'full_scorecard',        2000,  8000,  'Complete TBHI scorecard generation'),
  ('API Integration',     'api_response',          1500,  5000,  'External API response time'),
  ('Realtime',            'event_latency',          100,   500,  'Realtime event delivery latency'),
  ('Report Engine',       'report_generation',     5000, 30000,  'Full report generation end-to-end'),
  ('AI Agent',            'agent_execution',      10000, 60000,  'Single AI agent task execution'),
  ('Dashboard',           'page_load',             1000,  4000,  'Dashboard initial render time'),
  ('Authentication',      'sign_in',                500,  2000,  'User sign-in latency'),
  ('Benchmark',           'import_pipeline',      15000,120000,  'Full benchmark import pipeline'),
  ('Normalization Engine','normalize_batch',        3000, 15000,  'Batch normalization run');

-- Seed tbhi_denominator_checks
INSERT INTO tbhi_denominator_checks (check_name, check_description, check_type, severity) VALUES
  ('Denominator Exists',            'Denominator field is present and not null',                    'existence',        'critical'),
  ('Denominator Greater Than Zero', 'Denominator value must be > 0 to avoid division by zero',      'nonzero',          'critical'),
  ('Period Alignment',              'Numerator and denominator must cover the same time period',     'alignment',        'error'),
  ('Exposure Definition Match',     'Exposure definition must match TBHI metric catalog definition', 'definition_match', 'error'),
  ('Fallback Metric Trigger',       'Use fallback_metric_id when primary denominator is missing',    'fallback_trigger', 'warning');

-- Seed tbhi_rls_validation_rules
INSERT INTO tbhi_rls_validation_rules (rule_name, rule_description, applies_to_role, expected_result, critical_flag) VALUES
  ('Tenant Data Isolation',         'Tenant users only access records belonging to their tenant',             'client',     'user sees only own-tenant rows', true),
  ('Multi-Tenant Workspace Switch', 'Multi-tenant users can switch active workspace via session context',     'consultant', 'workspace switch updates RLS filter', true),
  ('Client Cross-Tenant Block',     'Clients cannot access data from other client organizations',             'client',     'cross-tenant query returns 0 rows', true),
  ('Consultant Scoped Access',      'Consultants access only assigned tenants or clients, not all tenants',   'consultant', 'unassigned-tenant query returns 0 rows', true),
  ('Admin Tenant Scoping',          'Admin access is scoped by tenant unless system-level admin',             'admin',      'non-system admin sees own tenant only', true),
  ('Benchmark Data Access',         'Clients cannot view raw benchmark_metrics of other organizations',       'client',     'other-org benchmark query returns 0 rows', true),
  ('Audit Log Visibility',          'Audit logs visible only to admins and the originating user',             'client',     'client sees only own audit records', false),
  ('RLS Policy Coverage',           'Every table with user data must have RLS enabled and 4 policies',       'admin',      'all tables have RLS enabled', true);
