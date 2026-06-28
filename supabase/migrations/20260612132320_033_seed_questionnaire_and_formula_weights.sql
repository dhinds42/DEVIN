-- Expand question_type check to include all types used by TBHI intake
ALTER TABLE question_bank DROP CONSTRAINT IF EXISTS question_bank_question_type_check;
ALTER TABLE question_bank ADD CONSTRAINT question_bank_question_type_check
  CHECK (question_type = ANY (ARRAY[
    'text','number','boolean','select','multi_select','multiselect',
    'date','file','scale','textarea','yes_no',
    'radio','slider','percentage','currency'
  ]));

-- ─── Questionnaire Sections ───────────────────────────────────────────────────
INSERT INTO questionnaire_sections (id, name, description, applies_to_all_modes, sort_order, is_required, is_active) VALUES
  ('a1000000-0000-0000-0000-000000000001', 'Company Profile',      'Basic information about your transportation company.',                       true,  1, true, true),
  ('a1000000-0000-0000-0000-000000000002', 'Financial Health',     'Key financial metrics that reflect your company''s fiscal strength.',        true,  2, true, true),
  ('a1000000-0000-0000-0000-000000000003', 'Operations',           'Day-to-day operational performance and efficiency.',                         true,  3, true, true),
  ('a1000000-0000-0000-0000-000000000004', 'Fleet Management',     'Fleet size, condition, maintenance practices, and technology.',              true,  4, true, true),
  ('a1000000-0000-0000-0000-000000000005', 'Safety',               'Safety culture, programs, and regulatory performance.',                      true,  5, true, true),
  ('a1000000-0000-0000-0000-000000000006', 'Compliance',           'Regulatory filings, licensing, and compliance program maturity.',            true,  6, true, true),
  ('a1000000-0000-0000-0000-000000000007', 'Workforce',            'Staffing, retention, training, and workforce development.',                  true,  7, true, true),
  ('a1000000-0000-0000-0000-000000000008', 'Technology',           'Systems, automation, and data capabilities across your operation.',          true,  8, true, true),
  ('a1000000-0000-0000-0000-000000000009', 'Customer Performance', 'Customer base, satisfaction, retention, and service quality.',               true,  9, true, true),
  ('a1000000-0000-0000-0000-000000000010', 'Growth Readiness',     'Capacity, capital, and strategic preparedness for expansion.',               true, 10, true, true),
  ('a1000000-0000-0000-0000-000000000011', 'Leadership',           'Leadership team strength, culture, and organizational alignment.',           true, 11, true, true),
  ('a1000000-0000-0000-0000-000000000012', 'Business Resilience',  'Risk management, continuity planning, and organizational durability.',       true, 12, true, true)
ON CONFLICT (id) DO NOTHING;

-- ─── Section 1: Company Profile ───────────────────────────────────────────────
INSERT INTO question_bank (id, section_id, question_text, question_type, category, applies_to_all_modes, options, validation, help_text, scoring_weight, sort_order, is_active) VALUES
  ('b1000000-0001-0000-0000-000000000001','a1000000-0000-0000-0000-000000000001','Legal Company Name','text','company_profile',true,NULL,'{"required":true,"placeholder":"e.g. Apex Freight Solutions LLC"}',NULL,0,1,true),
  ('b1000000-0001-0000-0000-000000000002','a1000000-0000-0000-0000-000000000001','Primary Transportation Mode','select','company_profile',true,'[{"value":"trucking","label":"Trucking (OTR / Regional)"},{"value":"logistics","label":"Logistics & 3PL"},{"value":"freight_brokerage","label":"Freight Brokerage"},{"value":"warehousing","label":"Warehousing & Distribution"},{"value":"nemt","label":"NEMT (Non-Emergency Medical)"},{"value":"last_mile","label":"Last-Mile Delivery"},{"value":"courier","label":"Courier & Messenger"},{"value":"public_transit","label":"Public Transit"},{"value":"school_transportation","label":"School Transportation"},{"value":"passenger","label":"Passenger Transportation"},{"value":"rail","label":"Rail"},{"value":"maritime","label":"Maritime & Inland Waterways"},{"value":"port_operations","label":"Port Operations"},{"value":"aviation","label":"Aviation & Air Cargo"},{"value":"pipeline","label":"Pipeline"},{"value":"intermodal","label":"Intermodal"},{"value":"drayage","label":"Drayage"},{"value":"specialized","label":"Specialized Transport"},{"value":"hazmat","label":"Hazmat"},{"value":"reefer","label":"Refrigerated / Reefer"},{"value":"bulk","label":"Bulk Carrier"},{"value":"heavy_haul","label":"Heavy Haul & Oversize"},{"value":"emerging","label":"Emerging Transportation Mode"}]','{"required":true}',NULL,0,2,true),
  ('b1000000-0001-0000-0000-000000000003','a1000000-0000-0000-0000-000000000001','Year Founded','number','company_profile',true,NULL,'{"required":true,"min":1900,"max":2026,"placeholder":"e.g. 2008"}',NULL,0,3,true),
  ('b1000000-0001-0000-0000-000000000004','a1000000-0000-0000-0000-000000000001','Headquarters State','select','company_profile',true,'[{"value":"AL","label":"AL"},{"value":"AK","label":"AK"},{"value":"AZ","label":"AZ"},{"value":"AR","label":"AR"},{"value":"CA","label":"CA"},{"value":"CO","label":"CO"},{"value":"CT","label":"CT"},{"value":"DE","label":"DE"},{"value":"FL","label":"FL"},{"value":"GA","label":"GA"},{"value":"HI","label":"HI"},{"value":"ID","label":"ID"},{"value":"IL","label":"IL"},{"value":"IN","label":"IN"},{"value":"IA","label":"IA"},{"value":"KS","label":"KS"},{"value":"KY","label":"KY"},{"value":"LA","label":"LA"},{"value":"ME","label":"ME"},{"value":"MD","label":"MD"},{"value":"MA","label":"MA"},{"value":"MI","label":"MI"},{"value":"MN","label":"MN"},{"value":"MS","label":"MS"},{"value":"MO","label":"MO"},{"value":"MT","label":"MT"},{"value":"NE","label":"NE"},{"value":"NV","label":"NV"},{"value":"NH","label":"NH"},{"value":"NJ","label":"NJ"},{"value":"NM","label":"NM"},{"value":"NY","label":"NY"},{"value":"NC","label":"NC"},{"value":"ND","label":"ND"},{"value":"OH","label":"OH"},{"value":"OK","label":"OK"},{"value":"OR","label":"OR"},{"value":"PA","label":"PA"},{"value":"RI","label":"RI"},{"value":"SC","label":"SC"},{"value":"SD","label":"SD"},{"value":"TN","label":"TN"},{"value":"TX","label":"TX"},{"value":"UT","label":"UT"},{"value":"VT","label":"VT"},{"value":"VA","label":"VA"},{"value":"WA","label":"WA"},{"value":"WV","label":"WV"},{"value":"WI","label":"WI"},{"value":"WY","label":"WY"}]','{"required":true}',NULL,0,4,true),
  ('b1000000-0001-0000-0000-000000000005','a1000000-0000-0000-0000-000000000001','Business Structure','radio','company_profile',true,'[{"value":"sole_prop","label":"Sole Proprietorship"},{"value":"partnership","label":"Partnership"},{"value":"llc","label":"LLC"},{"value":"corporation","label":"Corporation"},{"value":"s_corp","label":"S-Corp"}]','{"required":true}',NULL,0,5,true),
  ('b1000000-0001-0000-0000-000000000006','a1000000-0000-0000-0000-000000000001','Total Employees (including drivers)','number','company_profile',true,NULL,'{"required":true,"min":1,"placeholder":"e.g. 45"}',NULL,0,6,true),
  ('b1000000-0001-0000-0000-000000000007','a1000000-0000-0000-0000-000000000001','Annual Gross Revenue Range','radio','company_profile',true,'[{"value":"under_500k","label":"Under $500K"},{"value":"500k_1m","label":"$500K – $1M"},{"value":"1m_5m","label":"$1M – $5M"},{"value":"5m_10m","label":"$5M – $10M"},{"value":"10m_25m","label":"$10M – $25M"},{"value":"25m_50m","label":"$25M – $50M"},{"value":"50m_100m","label":"$50M – $100M"},{"value":"over_100m","label":"Over $100M"}]','{"required":true}',NULL,0,7,true),
  ('b1000000-0001-0000-0000-000000000008','a1000000-0000-0000-0000-000000000001','Primary Service Area','radio','company_profile',true,'[{"value":"local","label":"Local (within 100 mi)"},{"value":"regional","label":"Regional (100–500 mi)"},{"value":"national","label":"National"},{"value":"international","label":"International"}]','{"required":true}',NULL,0,8,true),
  ('b1000000-0001-0000-0000-000000000009','a1000000-0000-0000-0000-000000000001','USDOT Number','text','company_profile',true,NULL,'{"placeholder":"e.g. 1234567"}','Leave blank if not applicable',0,9,true),
  ('b1000000-0001-0000-0000-000000000010','a1000000-0000-0000-0000-000000000001','MC Number','text','company_profile',true,NULL,'{"placeholder":"e.g. MC-987654"}','Leave blank if not applicable',0,10,true),
  ('b1000000-0001-0000-0000-000000000011','a1000000-0000-0000-0000-000000000001','Brief Company Description','textarea','company_profile',true,NULL,'{"placeholder":"Describe your primary services, customers, and what makes your operation unique..."}','This helps us tailor your assessment',0,11,true)
ON CONFLICT (id) DO NOTHING;

-- ─── Section 2: Financial Health ──────────────────────────────────────────────
INSERT INTO question_bank (id, section_id, question_text, question_type, category, applies_to_all_modes, options, validation, help_text, scoring_weight, sort_order, is_active) VALUES
  ('b1000000-0002-0000-0000-000000000001','a1000000-0000-0000-0000-000000000002','Net Profit Margin (%)','percentage','financial_health',true,NULL,'{"required":true,"min":-100,"max":100}','Net income ÷ total revenue × 100',0.25,1,true),
  ('b1000000-0002-0000-0000-000000000002','a1000000-0000-0000-0000-000000000002','Operating Ratio (%)','percentage','financial_health',true,NULL,'{"required":true,"min":0,"max":200}','Operating expenses ÷ operating revenue × 100',0.25,2,true),
  ('b1000000-0002-0000-0000-000000000003','a1000000-0000-0000-0000-000000000002','Have you been profitable in each of the last 3 years?','boolean','financial_health',true,NULL,'{"required":true}',NULL,0.15,3,true),
  ('b1000000-0002-0000-0000-000000000004','a1000000-0000-0000-0000-000000000002','Do you have a business line of credit?','boolean','financial_health',true,NULL,'{"required":true}',NULL,0.10,4,true),
  ('b1000000-0002-0000-0000-000000000005','a1000000-0000-0000-0000-000000000002','Line of Credit Limit ($)','currency','financial_health',true,NULL,'{"placeholder":"e.g. 250000","showIf":{"field":"line_of_credit","operator":"eq","value":true}}',NULL,0,5,true),
  ('b1000000-0002-0000-0000-000000000006','a1000000-0000-0000-0000-000000000002','Average Days Sales Outstanding (DSO)','number','financial_health',true,NULL,'{"min":0,"max":365,"placeholder":"e.g. 32"}','Average days to collect receivables',0,6,true),
  ('b1000000-0002-0000-0000-000000000007','a1000000-0000-0000-0000-000000000002','Do you have a CFO, Controller, or dedicated financial manager?','boolean','financial_health',true,NULL,'{"required":true}',NULL,0.10,7,true),
  ('b1000000-0002-0000-0000-000000000008','a1000000-0000-0000-0000-000000000002','Fuel Cost as % of Revenue','percentage','financial_health',true,NULL,'{"min":0,"max":100}','Industry average: 25–35%',0,8,true),
  ('b1000000-0002-0000-0000-000000000009','a1000000-0000-0000-0000-000000000002','How would you describe your current debt load?','radio','financial_health',true,'[{"value":"debt_free","label":"Debt-free"},{"value":"manageable","label":"Manageable"},{"value":"elevated","label":"Elevated but sustainable"},{"value":"concerning","label":"Concerning"}]',NULL,NULL,0.15,9,true)
ON CONFLICT (id) DO NOTHING;

-- ─── Section 3: Operations ────────────────────────────────────────────────────
INSERT INTO question_bank (id, section_id, question_text, question_type, category, applies_to_all_modes, options, validation, help_text, scoring_weight, sort_order, is_active) VALUES
  ('b1000000-0003-0000-0000-000000000001','a1000000-0000-0000-0000-000000000003','Average Loads / Trips per Week','number','operations',true,NULL,'{"required":true,"min":0,"placeholder":"e.g. 120"}',NULL,0,1,true),
  ('b1000000-0003-0000-0000-000000000002','a1000000-0000-0000-0000-000000000003','On-Time Delivery Rate (%)','percentage','operations',true,NULL,'{"required":true,"min":0,"max":100}',NULL,0.35,2,true),
  ('b1000000-0003-0000-0000-000000000003','a1000000-0000-0000-0000-000000000003','Current Capacity Utilization (%)','slider','operations',true,NULL,'{"required":true,"min":0,"max":100}','How much of your fleet/labor capacity is currently in use?',0.25,3,true),
  ('b1000000-0003-0000-0000-000000000004','a1000000-0000-0000-0000-000000000003','Do you use a Transportation Management System (TMS)?','boolean','operations',true,NULL,'{"required":true}',NULL,0.20,4,true),
  ('b1000000-0003-0000-0000-000000000005','a1000000-0000-0000-0000-000000000003','Which TMS do you use?','text','operations',true,NULL,'{"placeholder":"e.g. McLeod, MercuryGate, Samsara","showIf":{"field":"uses_tms","operator":"eq","value":true}}',NULL,0,5,true),
  ('b1000000-0003-0000-0000-000000000006','a1000000-0000-0000-0000-000000000003','Average Revenue per Load / Trip ($)','currency','operations',true,NULL,'{"placeholder":"e.g. 1800"}',NULL,0,6,true),
  ('b1000000-0003-0000-0000-000000000007','a1000000-0000-0000-0000-000000000003','Operating Hours','radio','operations',true,'[{"value":"24_7","label":"24 / 7"},{"value":"weekdays_extended","label":"Weekdays (extended)"},{"value":"weekdays_standard","label":"Weekdays (standard)"},{"value":"variable","label":"Variable / on-demand"}]','{"required":true}',NULL,0.20,7,true),
  ('b1000000-0003-0000-0000-000000000008','a1000000-0000-0000-0000-000000000003','Biggest operational challenge right now','select','operations',true,'[{"value":"driver_shortage","label":"Driver Shortage"},{"value":"fuel_costs","label":"Fuel Costs"},{"value":"capacity","label":"Capacity / Equipment"},{"value":"cash_flow","label":"Cash Flow"},{"value":"technology","label":"Technology Gaps"},{"value":"compliance","label":"Compliance / Regulatory"},{"value":"customer_demands","label":"Customer Demands"},{"value":"other","label":"Other"}]',NULL,NULL,0,8,true)
ON CONFLICT (id) DO NOTHING;

-- ─── Section 4: Fleet Management ─────────────────────────────────────────────
INSERT INTO question_bank (id, section_id, question_text, question_type, category, applies_to_all_modes, options, validation, help_text, scoring_weight, sort_order, is_active) VALUES
  ('b1000000-0004-0000-0000-000000000001','a1000000-0000-0000-0000-000000000004','Total Fleet Size (power units)','number','fleet_management',true,NULL,'{"required":true,"min":1,"placeholder":"e.g. 24"}',NULL,0,1,true),
  ('b1000000-0004-0000-0000-000000000002','a1000000-0000-0000-0000-000000000004','Average Vehicle Age (years)','number','fleet_management',true,NULL,'{"required":true,"min":0,"max":50,"placeholder":"e.g. 4"}',NULL,0.20,2,true),
  ('b1000000-0004-0000-0000-000000000003','a1000000-0000-0000-0000-000000000004','Fleet Ownership Model','radio','fleet_management',true,'[{"value":"owned","label":"Primarily Owned"},{"value":"leased","label":"Primarily Leased"},{"value":"owner_ops","label":"Owner-Operators"},{"value":"mixed","label":"Mixed Model"}]','{"required":true}',NULL,0,3,true),
  ('b1000000-0004-0000-0000-000000000004','a1000000-0000-0000-0000-000000000004','Do you have a formal preventive maintenance program?','boolean','fleet_management',true,NULL,'{"required":true}',NULL,0.25,4,true),
  ('b1000000-0004-0000-0000-000000000005','a1000000-0000-0000-0000-000000000004','GPS / Telematics installed on all vehicles?','boolean','fleet_management',true,NULL,'{"required":true}',NULL,0.25,5,true),
  ('b1000000-0004-0000-0000-000000000006','a1000000-0000-0000-0000-000000000004','Do you use a fleet management software system?','boolean','fleet_management',true,NULL,NULL,NULL,0.15,6,true),
  ('b1000000-0004-0000-0000-000000000007','a1000000-0000-0000-0000-000000000004','Which fleet management system?','text','fleet_management',true,NULL,'{"placeholder":"e.g. Samsara, Verizon Connect, Geotab","showIf":{"field":"has_fleet_mgmt_system","operator":"eq","value":true}}',NULL,0,7,true),
  ('b1000000-0004-0000-0000-000000000008','a1000000-0000-0000-0000-000000000004','Annual Maintenance Cost per Vehicle ($)','currency','fleet_management',true,NULL,'{"placeholder":"e.g. 12000"}','Include parts, labor, and unplanned repairs',0,8,true),
  ('b1000000-0004-0000-0000-000000000009','a1000000-0000-0000-0000-000000000004','Fleet Compliance Rate (%)','percentage','fleet_management',true,NULL,'{"min":0,"max":100}','Percentage of vehicles current on all inspections & registrations',0.15,9,true)
ON CONFLICT (id) DO NOTHING;

-- ─── Section 5: Safety ────────────────────────────────────────────────────────
INSERT INTO question_bank (id, section_id, question_text, question_type, category, applies_to_all_modes, options, validation, help_text, scoring_weight, sort_order, is_active) VALUES
  ('b1000000-0005-0000-0000-000000000001','a1000000-0000-0000-0000-000000000005','FMCSA Safety Rating','radio','safety',true,'[{"value":"satisfactory","label":"Satisfactory"},{"value":"conditional","label":"Conditional"},{"value":"unsatisfactory","label":"Unsatisfactory"},{"value":"not_rated","label":"Not Rated / N/A"}]','{"required":true}',NULL,0.20,1,true),
  ('b1000000-0005-0000-0000-000000000002','a1000000-0000-0000-0000-000000000005','DOT Recordable Accidents in Last 12 Months','number','safety',true,NULL,'{"required":true,"min":0,"placeholder":"e.g. 2"}',NULL,0.25,2,true),
  ('b1000000-0005-0000-0000-000000000003','a1000000-0000-0000-0000-000000000005','DOT Violations in Last 12 Months','number','safety',true,NULL,'{"required":true,"min":0,"placeholder":"e.g. 5"}',NULL,0.20,3,true),
  ('b1000000-0005-0000-0000-000000000004','a1000000-0000-0000-0000-000000000005','Do you have a dedicated Safety Director or Manager?','boolean','safety',true,NULL,'{"required":true}',NULL,0.10,4,true),
  ('b1000000-0005-0000-0000-000000000005','a1000000-0000-0000-0000-000000000005','Is a DOT drug & alcohol testing program in place?','boolean','safety',true,NULL,'{"required":true}',NULL,0.10,5,true),
  ('b1000000-0005-0000-0000-000000000006','a1000000-0000-0000-0000-000000000005','Do you have a formal Safety Management System (SMS)?','boolean','safety',true,NULL,NULL,NULL,0,6,true),
  ('b1000000-0005-0000-0000-000000000007','a1000000-0000-0000-0000-000000000005','HOS Compliance Rate (%)','percentage','safety',true,NULL,'{"min":0,"max":100}','Estimated hours-of-service violation-free rate',0,7,true),
  ('b1000000-0005-0000-0000-000000000008','a1000000-0000-0000-0000-000000000005','Cargo Loss / Damage Claim Rate (%)','percentage','safety',true,NULL,'{"min":0,"max":100}','Claims as % of total loads',0,8,true),
  ('b1000000-0005-0000-0000-000000000009','a1000000-0000-0000-0000-000000000005','How would you rate your overall safety culture?','slider','safety',true,NULL,'{"required":true,"min":1,"max":10}','1 = reactive, 10 = proactive & embedded',0.15,9,true)
ON CONFLICT (id) DO NOTHING;

-- ─── Section 6: Compliance ────────────────────────────────────────────────────
INSERT INTO question_bank (id, section_id, question_text, question_type, category, applies_to_all_modes, options, validation, help_text, scoring_weight, sort_order, is_active) VALUES
  ('b1000000-0006-0000-0000-000000000001','a1000000-0000-0000-0000-000000000006','Are all regulatory filings and licenses current?','boolean','compliance',true,NULL,'{"required":true}',NULL,0.25,1,true),
  ('b1000000-0006-0000-0000-000000000002','a1000000-0000-0000-0000-000000000006','Is your fleet fully ELD mandate compliant?','boolean','compliance',true,NULL,'{"required":true}',NULL,0.25,2,true),
  ('b1000000-0006-0000-0000-000000000003','a1000000-0000-0000-0000-000000000006','IFTA reporting current (if applicable)?','radio','compliance',true,'[{"value":"yes","label":"Yes, current"},{"value":"not_applicable","label":"Not applicable"},{"value":"no","label":"No / behind"}]',NULL,NULL,0,3,true),
  ('b1000000-0006-0000-0000-000000000004','a1000000-0000-0000-0000-000000000006','Do you have a documented permit management process?','boolean','compliance',true,NULL,NULL,NULL,0,4,true),
  ('b1000000-0006-0000-0000-000000000005','a1000000-0000-0000-0000-000000000006','Any outstanding citations or penalties?','boolean','compliance',true,NULL,'{"required":true}',NULL,0.20,5,true),
  ('b1000000-0006-0000-0000-000000000006','a1000000-0000-0000-0000-000000000006','Last DOT Compliance Review / Audit Result','radio','compliance',true,'[{"value":"satisfactory","label":"Satisfactory"},{"value":"conditional","label":"Conditional"},{"value":"unsatisfactory","label":"Unsatisfactory"},{"value":"never_audited","label":"Never audited"},{"value":"na","label":"Not applicable"}]',NULL,NULL,0.15,6,true),
  ('b1000000-0006-0000-0000-000000000007','a1000000-0000-0000-0000-000000000006','Is there a designated compliance officer or team?','boolean','compliance',true,NULL,NULL,NULL,0,7,true),
  ('b1000000-0006-0000-0000-000000000008','a1000000-0000-0000-0000-000000000006','Has your insurance coverage been reviewed for adequacy in the last 12 months?','boolean','compliance',true,NULL,'{"required":true}',NULL,0.15,8,true)
ON CONFLICT (id) DO NOTHING;

-- ─── Section 7: Workforce ─────────────────────────────────────────────────────
INSERT INTO question_bank (id, section_id, question_text, question_type, category, applies_to_all_modes, options, validation, help_text, scoring_weight, sort_order, is_active) VALUES
  ('b1000000-0007-0000-0000-000000000001','a1000000-0000-0000-0000-000000000007','Total Driver Count','number','workforce',true,NULL,'{"required":true,"min":0,"placeholder":"e.g. 18"}',NULL,0,1,true),
  ('b1000000-0007-0000-0000-000000000002','a1000000-0000-0000-0000-000000000007','Annual Driver Turnover Rate (%)','percentage','workforce',true,NULL,'{"required":true,"min":0,"max":200}','Industry average for truckload: ~90%',0.25,2,true),
  ('b1000000-0007-0000-0000-000000000003','a1000000-0000-0000-0000-000000000007','Average Driver Tenure (years)','number','workforce',true,NULL,'{"required":true,"min":0,"max":40,"placeholder":"e.g. 3.5"}',NULL,0.20,3,true),
  ('b1000000-0007-0000-0000-000000000004','a1000000-0000-0000-0000-000000000007','Is driver shortage currently impacting your operations?','boolean','workforce',true,NULL,'{"required":true}',NULL,0,4,true),
  ('b1000000-0007-0000-0000-000000000005','a1000000-0000-0000-0000-000000000007','Primary Driver Compensation Structure','radio','workforce',true,'[{"value":"per_mile","label":"Per Mile"},{"value":"hourly","label":"Hourly"},{"value":"salary","label":"Salary"},{"value":"percentage","label":"% of Load Revenue"},{"value":"mixed","label":"Mixed"}]','{"required":true}',NULL,0,5,true),
  ('b1000000-0007-0000-0000-000000000006','a1000000-0000-0000-0000-000000000007','Do you offer health benefits to drivers?','boolean','workforce',true,NULL,'{"required":true}',NULL,0.20,6,true),
  ('b1000000-0007-0000-0000-000000000007','a1000000-0000-0000-0000-000000000007','Is there a formal onboarding / training program for new hires?','boolean','workforce',true,NULL,'{"required":true}',NULL,0.20,7,true),
  ('b1000000-0007-0000-0000-000000000008','a1000000-0000-0000-0000-000000000007','Average Time to Hire a Driver (days)','number','workforce',true,NULL,'{"min":0,"max":365,"placeholder":"e.g. 21"}',NULL,0,8,true),
  ('b1000000-0007-0000-0000-000000000009','a1000000-0000-0000-0000-000000000007','Estimated Employee Satisfaction Score (1–10)','slider','workforce',true,NULL,'{"min":1,"max":10}','1 = very low, 10 = excellent',0.15,9,true)
ON CONFLICT (id) DO NOTHING;

-- ─── Section 8: Technology ────────────────────────────────────────────────────
INSERT INTO question_bank (id, section_id, question_text, question_type, category, applies_to_all_modes, options, validation, help_text, scoring_weight, sort_order, is_active) VALUES
  ('b1000000-0008-0000-0000-000000000001','a1000000-0000-0000-0000-000000000008','Transportation Management System (TMS) in use?','boolean','technology',true,NULL,'{"required":true}',NULL,0.20,1,true),
  ('b1000000-0008-0000-0000-000000000002','a1000000-0000-0000-0000-000000000008','ERP or back-office accounting system in use?','boolean','technology',true,NULL,'{"required":true}',NULL,0.15,2,true),
  ('b1000000-0008-0000-0000-000000000003','a1000000-0000-0000-0000-000000000008','Customer self-service portal or tracking?','boolean','technology',true,NULL,NULL,NULL,0.10,3,true),
  ('b1000000-0008-0000-0000-000000000004','a1000000-0000-0000-0000-000000000008','Mobile app for drivers (dispatch, POD, HOS)?','boolean','technology',true,NULL,NULL,NULL,0.10,4,true),
  ('b1000000-0008-0000-0000-000000000005','a1000000-0000-0000-0000-000000000008','Electronic invoicing and billing?','boolean','technology',true,NULL,NULL,NULL,0.10,5,true),
  ('b1000000-0008-0000-0000-000000000006','a1000000-0000-0000-0000-000000000008','Fuel management / fuel card program?','boolean','technology',true,NULL,NULL,NULL,0,6,true),
  ('b1000000-0008-0000-0000-000000000007','a1000000-0000-0000-0000-000000000008','Document management system?','boolean','technology',true,NULL,NULL,NULL,0,7,true),
  ('b1000000-0008-0000-0000-000000000008','a1000000-0000-0000-0000-000000000008','Overall Automation Level','radio','technology',true,'[{"value":"manual","label":"Mostly Manual"},{"value":"partial","label":"Partially Automated"},{"value":"semi","label":"Semi-Automated"},{"value":"highly","label":"Highly Automated"}]','{"required":true}',NULL,0.20,8,true),
  ('b1000000-0008-0000-0000-000000000009','a1000000-0000-0000-0000-000000000008','Data Analytics Capability','radio','technology',true,'[{"value":"none","label":"None / spreadsheets only"},{"value":"basic","label":"Basic reporting"},{"value":"intermediate","label":"Dashboards & KPIs"},{"value":"advanced","label":"Predictive / BI tools"}]',NULL,NULL,0.15,9,true),
  ('b1000000-0008-0000-0000-000000000010','a1000000-0000-0000-0000-000000000008','Willingness to Invest in Technology (next 12 months)','radio','technology',true,'[{"value":"none","label":"No budget allocated"},{"value":"low","label":"Minor upgrades only"},{"value":"moderate","label":"Moderate investment"},{"value":"significant","label":"Significant investment planned"}]',NULL,NULL,0,10,true)
ON CONFLICT (id) DO NOTHING;

-- ─── Section 9: Customer Performance ─────────────────────────────────────────
INSERT INTO question_bank (id, section_id, question_text, question_type, category, applies_to_all_modes, options, validation, help_text, scoring_weight, sort_order, is_active) VALUES
  ('b1000000-0009-0000-0000-000000000001','a1000000-0000-0000-0000-000000000009','Number of Active Customers','number','customer_performance',true,NULL,'{"required":true,"min":1,"placeholder":"e.g. 32"}',NULL,0,1,true),
  ('b1000000-0009-0000-0000-000000000002','a1000000-0000-0000-0000-000000000009','Top 3 Customers as % of Total Revenue','percentage','customer_performance',true,NULL,'{"required":true,"min":0,"max":100}','Concentration risk indicator — ideal is below 40%',0.25,2,true),
  ('b1000000-0009-0000-0000-000000000003','a1000000-0000-0000-0000-000000000009','Annual Customer Retention Rate (%)','percentage','customer_performance',true,NULL,'{"required":true,"min":0,"max":100}',NULL,0.30,3,true),
  ('b1000000-0009-0000-0000-000000000004','a1000000-0000-0000-0000-000000000009','Do you have formal Service Level Agreements (SLAs) with customers?','boolean','customer_performance',true,NULL,'{"required":true}',NULL,0.15,4,true),
  ('b1000000-0009-0000-0000-000000000005','a1000000-0000-0000-0000-000000000009','Average Days to Resolve Customer Complaints','number','customer_performance',true,NULL,'{"min":0,"max":90,"placeholder":"e.g. 3"}',NULL,0,5,true),
  ('b1000000-0009-0000-0000-000000000006','a1000000-0000-0000-0000-000000000009','Net Promoter Score (NPS), if tracked','number','customer_performance',true,NULL,'{"min":-100,"max":100,"placeholder":"e.g. 42"}','Leave blank if not measured',0.10,6,true),
  ('b1000000-0009-0000-0000-000000000007','a1000000-0000-0000-0000-000000000009','Average Contract / Relationship Length','radio','customer_performance',true,'[{"value":"spot","label":"Spot / transactional only"},{"value":"under_1yr","label":"Under 1 year"},{"value":"1_3yr","label":"1–3 years"},{"value":"over_3yr","label":"Over 3 years"},{"value":"mixed","label":"Mixed"}]',NULL,NULL,0.20,7,true)
ON CONFLICT (id) DO NOTHING;

-- ─── Section 10: Growth Readiness ────────────────────────────────────────────
INSERT INTO question_bank (id, section_id, question_text, question_type, category, applies_to_all_modes, options, validation, help_text, scoring_weight, sort_order, is_active) VALUES
  ('b1000000-0010-0000-0000-000000000001','a1000000-0000-0000-0000-000000000010','Do you have active expansion plans in the next 12 months?','boolean','growth_readiness',true,NULL,'{"required":true}',NULL,0.20,1,true),
  ('b1000000-0010-0000-0000-000000000002','a1000000-0000-0000-0000-000000000010','Planned expansion type','multiselect','growth_readiness',true,'[{"value":"new_lanes","label":"New lanes / routes"},{"value":"new_equipment","label":"New equipment"},{"value":"new_services","label":"New service lines"},{"value":"new_markets","label":"New geographic markets"},{"value":"acquisition","label":"Acquisition / M&A"},{"value":"headcount","label":"Headcount growth"}]','{"showIf":{"field":"expansion_plans","operator":"eq","value":true}}',NULL,0,2,true),
  ('b1000000-0010-0000-0000-000000000003','a1000000-0000-0000-0000-000000000010','Is capital available to fund growth?','boolean','growth_readiness',true,NULL,'{"required":true}',NULL,0.30,3,true),
  ('b1000000-0010-0000-0000-000000000004','a1000000-0000-0000-0000-000000000010','Is there a documented strategic plan?','boolean','growth_readiness',true,NULL,'{"required":true}',NULL,0.25,4,true),
  ('b1000000-0010-0000-0000-000000000005','a1000000-0000-0000-0000-000000000010','Are your core processes scalable without major rework?','boolean','growth_readiness',true,NULL,'{"required":true}',NULL,0.25,5,true),
  ('b1000000-0010-0000-0000-000000000006','a1000000-0000-0000-0000-000000000010','Target Revenue Growth Rate (% per year)','percentage','growth_readiness',true,NULL,'{"min":-50,"max":500,"placeholder":"e.g. 20"}',NULL,0,6,true),
  ('b1000000-0010-0000-0000-000000000007','a1000000-0000-0000-0000-000000000010','M&A Interest','radio','growth_readiness',true,'[{"value":"buyer","label":"Interested as a buyer"},{"value":"seller","label":"Open to selling"},{"value":"both","label":"Both"},{"value":"neither","label":"Neither currently"}]',NULL,NULL,0,7,true),
  ('b1000000-0010-0000-0000-000000000008','a1000000-0000-0000-0000-000000000010','Top barriers to growth (select all that apply)','multiselect','growth_readiness',true,'[{"value":"capital","label":"Capital / Financing"},{"value":"drivers","label":"Driver Shortage"},{"value":"equipment","label":"Equipment Availability"},{"value":"technology","label":"Technology Limitations"},{"value":"processes","label":"Internal Processes"},{"value":"market","label":"Market / Competition"},{"value":"regulatory","label":"Regulatory Burden"}]',NULL,NULL,0,8,true)
ON CONFLICT (id) DO NOTHING;

-- ─── Section 11: Leadership ───────────────────────────────────────────────────
INSERT INTO question_bank (id, section_id, question_text, question_type, category, applies_to_all_modes, options, validation, help_text, scoring_weight, sort_order, is_active) VALUES
  ('b1000000-0011-0000-0000-000000000001','a1000000-0000-0000-0000-000000000011','Average Leadership Team Tenure at Company (years)','number','leadership',true,NULL,'{"required":true,"min":0,"max":50,"placeholder":"e.g. 6"}',NULL,0.15,1,true),
  ('b1000000-0011-0000-0000-000000000002','a1000000-0000-0000-0000-000000000011','Leadership Team Average Industry Experience (years)','number','leadership',true,NULL,'{"required":true,"min":0,"max":50,"placeholder":"e.g. 14"}',NULL,0.15,2,true),
  ('b1000000-0011-0000-0000-000000000003','a1000000-0000-0000-0000-000000000011','Is there a documented, current org chart?','boolean','leadership',true,NULL,'{"required":true}',NULL,0.08,3,true),
  ('b1000000-0011-0000-0000-000000000004','a1000000-0000-0000-0000-000000000011','Is there a formal performance review process?','boolean','leadership',true,NULL,'{"required":true}',NULL,0.12,4,true),
  ('b1000000-0011-0000-0000-000000000005','a1000000-0000-0000-0000-000000000011','Is succession planning in place for key leadership roles?','boolean','leadership',true,NULL,'{"required":true}',NULL,0.15,5,true),
  ('b1000000-0011-0000-0000-000000000006','a1000000-0000-0000-0000-000000000011','Do you have a board of directors or advisory board?','boolean','leadership',true,NULL,NULL,NULL,0,6,true),
  ('b1000000-0011-0000-0000-000000000007','a1000000-0000-0000-0000-000000000011','How would you characterize leadership decision-making?','radio','leadership',true,'[{"value":"reactive","label":"Reactive — we respond to problems"},{"value":"balanced","label":"Balanced — mix of reactive and proactive"},{"value":"proactive","label":"Proactive — we anticipate and plan"}]','{"required":true}',NULL,0.20,7,true),
  ('b1000000-0011-0000-0000-000000000008','a1000000-0000-0000-0000-000000000011','Clarity of Strategic Vision (1–10)','slider','leadership',true,NULL,'{"required":true,"min":1,"max":10}','1 = unclear / undefined, 10 = crystal clear and communicated',0.15,8,true),
  ('b1000000-0011-0000-0000-000000000009','a1000000-0000-0000-0000-000000000011','Is there a leadership development or mentoring program?','boolean','leadership',true,NULL,NULL,NULL,0,9,true)
ON CONFLICT (id) DO NOTHING;

-- ─── Section 12: Business Resilience ─────────────────────────────────────────
INSERT INTO question_bank (id, section_id, question_text, question_type, category, applies_to_all_modes, options, validation, help_text, scoring_weight, sort_order, is_active) VALUES
  ('b1000000-0012-0000-0000-000000000001','a1000000-0000-0000-0000-000000000012','Is there a documented Business Continuity Plan (BCP)?','boolean','business_resilience',true,NULL,'{"required":true}',NULL,0.20,1,true),
  ('b1000000-0012-0000-0000-000000000002','a1000000-0000-0000-0000-000000000012','Is a cybersecurity program in place?','boolean','business_resilience',true,NULL,'{"required":true}',NULL,0.15,2,true),
  ('b1000000-0012-0000-0000-000000000003','a1000000-0000-0000-0000-000000000012','Are data backup and recovery procedures in place?','boolean','business_resilience',true,NULL,'{"required":true}',NULL,0.15,3,true),
  ('b1000000-0012-0000-0000-000000000004','a1000000-0000-0000-0000-000000000012','Do you use a fuel hedging or cost mitigation strategy?','boolean','business_resilience',true,NULL,NULL,NULL,0,4,true),
  ('b1000000-0012-0000-0000-000000000005','a1000000-0000-0000-0000-000000000012','Does any single customer represent >30% of revenue?','boolean','business_resilience',true,NULL,'{"required":true}',NULL,0.15,5,true),
  ('b1000000-0012-0000-0000-000000000006','a1000000-0000-0000-0000-000000000012','Key Person Dependency Risk','radio','business_resilience',true,'[{"value":"low","label":"Low — distributed across team"},{"value":"medium","label":"Medium — 2–3 critical people"},{"value":"high","label":"High — 1–2 irreplaceable people"}]','{"required":true}',NULL,0.15,6,true),
  ('b1000000-0012-0000-0000-000000000007','a1000000-0000-0000-0000-000000000012','Operating Cash Reserves (months of runway)','number','business_resilience',true,NULL,'{"required":true,"min":0,"max":60,"placeholder":"e.g. 3"}','How many months could you operate without new revenue?',0.20,7,true),
  ('b1000000-0012-0000-0000-000000000008','a1000000-0000-0000-0000-000000000012','Is there an emergency response plan for incidents?','boolean','business_resilience',true,NULL,NULL,NULL,0,8,true),
  ('b1000000-0012-0000-0000-000000000009','a1000000-0000-0000-0000-000000000012','Overall Disruption Preparedness (1–10)','slider','business_resilience',true,NULL,'{"required":true,"min":1,"max":10}','1 = not prepared, 10 = fully documented and tested plans',0,9,true)
ON CONFLICT (id) DO NOTHING;

-- ─── Formula Library + Weights ────────────────────────────────────────────────
INSERT INTO formula_library (id, name, slug, description, formula_type, applies_to_all_modes, is_active, version)
VALUES ('c1000000-0000-0000-0000-000000000001','TBHI Score Formula','tbhi_score','Weighted category scoring formula for the Transportation Business Health Index.','weighted_average',true,true,'1.0')
ON CONFLICT (id) DO NOTHING;

INSERT INTO formula_weights (id, formula_id, category, weight, is_active) VALUES
  ('d1000000-0000-0000-0000-000000000001','c1000000-0000-0000-0000-000000000001','financial_health',          0.10,true),
  ('d1000000-0000-0000-0000-000000000002','c1000000-0000-0000-0000-000000000001','operations',                0.10,true),
  ('d1000000-0000-0000-0000-000000000003','c1000000-0000-0000-0000-000000000001','fleet_management',          0.10,true),
  ('d1000000-0000-0000-0000-000000000004','c1000000-0000-0000-0000-000000000001','safety',                    0.10,true),
  ('d1000000-0000-0000-0000-000000000005','c1000000-0000-0000-0000-000000000001','compliance',                0.10,true),
  ('d1000000-0000-0000-0000-000000000006','c1000000-0000-0000-0000-000000000001','workforce',                 0.10,true),
  ('d1000000-0000-0000-0000-000000000007','c1000000-0000-0000-0000-000000000001','technology',                0.08,true),
  ('d1000000-0000-0000-0000-000000000008','c1000000-0000-0000-0000-000000000001','customer_performance',      0.08,true),
  ('d1000000-0000-0000-0000-000000000009','c1000000-0000-0000-0000-000000000001','growth_readiness',          0.08,true),
  ('d1000000-0000-0000-0000-000000000010','c1000000-0000-0000-0000-000000000001','profitability_intelligence',0.08,true),
  ('d1000000-0000-0000-0000-000000000011','c1000000-0000-0000-0000-000000000001','leadership',                0.05,true),
  ('d1000000-0000-0000-0000-000000000012','c1000000-0000-0000-0000-000000000001','business_resilience',       0.03,true)
ON CONFLICT (id) DO NOTHING;
