-- ── Seed source_library with all 6 source groups ─────────────────────────────

INSERT INTO source_library (
  source_name, source_group, publisher, source_type, transportation_mode,
  benchmark_category, file_type, source_year, update_frequency,
  extraction_priority, confidence_score, active_status, notes
) VALUES

-- ── ATRI Research Reports ────────────────────────────────────────────────────
('Operational Costs of Trucking',
 'ATRI Research Reports', 'American Transportation Research Institute',
 'research_report', 'trucking', 'Operational Costs', 'pdf',
 2023, 'annual', 10, 9.5, true,
 'Flagship annual cost benchmarking report covering fuel, labor, maintenance, insurance per mile'),

('Truck Driver Detention Research',
 'ATRI Research Reports', 'American Transportation Research Institute',
 'research_report', 'trucking', 'Driver Detention', 'pdf',
 2023, 'annual', 9, 9.2, true,
 'Quantifies cost and productivity impact of shipper/receiver detention on carriers'),

('Trucking Industry Concerns Survey',
 'ATRI Research Reports', 'American Transportation Research Institute',
 'research_report', 'trucking', 'Strategic Risk', 'pdf',
 2023, 'annual', 8, 9.0, true,
 'Annual survey of top concerns from trucking executives and drivers'),

('Commercial Motor Vehicle Crash Prediction Model',
 'ATRI Research Reports', 'American Transportation Research Institute',
 'research_report', 'trucking', 'Crash Prediction', 'pdf',
 2022, 'annual', 9, 9.3, true,
 'Predictive analytics model for identifying high-risk carrier behaviors'),

('Crash Accountability Report',
 'ATRI Research Reports', 'American Transportation Research Institute',
 'research_report', 'trucking', 'Crash Accountability', 'pdf',
 2023, 'annual', 9, 9.1, true,
 'Analyzes proportionate fault in truck-involved crashes using police reports'),

('Truck Driver Health and Medical Issues',
 'ATRI Research Reports', 'American Transportation Research Institute',
 'research_report', 'trucking', 'Driver Health', 'pdf',
 2023, 'annual', 8, 8.8, true,
 'Comprehensive study on driver health conditions, lifestyle, and cost implications'),

('Trucking Disaster Preparedness and COVID-19',
 'ATRI Research Reports', 'American Transportation Research Institute',
 'research_report', 'trucking', 'Strategic Risk', 'pdf',
 2022, 'on_demand', 7, 8.5, true,
 'Resilience and continuity planning frameworks for trucking operations'),

('Cost of Diesel Technician Shortage',
 'ATRI Research Reports', 'American Transportation Research Institute',
 'research_report', 'trucking', 'Diesel Technician Shortage', 'pdf',
 2023, 'annual', 9, 9.0, true,
 'Quantifies fleet downtime and repair cost increases from technician vacancy rates'),

('Truck Parking Survey',
 'ATRI Research Reports', 'American Transportation Research Institute',
 'research_report', 'trucking', 'Truck Parking', 'pdf',
 2023, 'annual', 8, 8.7, true,
 'National survey of truck parking shortages, hours of service impacts, safety risks'),

('Trucking Industry Driver Demographics',
 'ATRI Research Reports', 'American Transportation Research Institute',
 'research_report', 'trucking', 'Driver Demographics', 'pdf',
 2023, 'annual', 8, 9.0, true,
 'Demographic composition of the driver workforce including age, gender, ethnicity trends'),

('Cargo Theft: Annual Report',
 'ATRI Research Reports', 'American Transportation Research Institute',
 'research_report', 'trucking', 'Cargo Theft', 'pdf',
 2023, 'annual', 8, 8.9, true,
 'National cargo theft trends, hotspots, commodity targets, and carrier risk profiles'),

('Insurance Cost and Underwriting Trends',
 'ATRI Research Reports', 'American Transportation Research Institute',
 'research_report', 'trucking', 'Insurance Cost Risk', 'pdf',
 2023, 'annual', 9, 9.0, true,
 'Rate trends, nuclear verdict impact, and carrier insurability risk factors'),

('Driver-Facing Camera Technology',
 'ATRI Research Reports', 'American Transportation Research Institute',
 'research_report', 'trucking', 'Driver-Facing Cameras', 'pdf',
 2022, 'annual', 7, 8.6, true,
 'Driver and fleet perspectives on in-cab camera adoption, safety ROI, and privacy issues'),

-- ── ExxonMobil Land Fuels White Papers ──────────────────────────────────────
('ExxonMobil Renewable Diesel Technology Overview',
 'ExxonMobil Land Fuels White Paper', 'ExxonMobil',
 'white_paper', 'trucking', 'Renewable Diesel', 'pdf',
 2023, 'on_demand', 8, 8.5, true,
 'Technical overview of renewable diesel production, performance specs, and fleet adoption economics'),

('ExxonMobil EV Readiness for Commercial Fleets',
 'ExxonMobil Land Fuels White Paper', 'ExxonMobil',
 'white_paper', 'trucking', 'EV Readiness', 'pdf',
 2023, 'on_demand', 8, 8.3, true,
 'Infrastructure requirements, TCO comparison, and transition roadmap for EV fleet adoption'),

('ExxonMobil Fleet Fuel Benchmarking Guide',
 'ExxonMobil Land Fuels White Paper', 'ExxonMobil',
 'white_paper', 'trucking', 'Fuel Benchmarking', 'pdf',
 2023, 'annual', 9, 8.7, true,
 'Fleet fuel cost per mile benchmarks, bulk purchasing strategies, and lubricant optimization'),

('ExxonMobil Emissions Benchmarking for Commercial Transport',
 'ExxonMobil Land Fuels White Paper', 'ExxonMobil',
 'white_paper', 'trucking', 'Emissions Benchmarking', 'pdf',
 2023, 'annual', 8, 8.4, true,
 'Carbon intensity baselines, Scope 1/2/3 emission factors, and reduction pathway options'),

-- ── Transportation Data Sources Master Reference ─────────────────────────────
('FMCSA Motor Carrier Safety Database',
 'Transportation Data Sources Master Reference', 'Federal Motor Carrier Safety Administration',
 'government_database', 'trucking', 'Safety Research', 'api',
 2024, 'monthly', 10, 9.8, true,
 'Real-time carrier safety ratings, SMS scores, OOS rates, crash data via API'),

('BLS Occupational Employment & Wages — Truck Drivers',
 'Transportation Data Sources Master Reference', 'Bureau of Labor Statistics',
 'government_database', 'trucking', 'Workforce Research', 'api',
 2024, 'annual', 9, 9.5, true,
 'OES wage data for truck drivers, diesel mechanics, and dispatchers by geography'),

('EIA Weekly Retail Diesel Fuel Prices',
 'Transportation Data Sources Master Reference', 'Energy Information Administration',
 'government_database', 'trucking', 'Fuel Benchmarking', 'api',
 2024, 'weekly', 10, 9.9, true,
 'National and regional retail diesel prices, updated weekly'),

('BTS Freight Transportation Indicators',
 'Transportation Data Sources Master Reference', 'Bureau of Transportation Statistics',
 'government_database', 'all_modes', 'Operational Costs', 'api',
 2024, 'monthly', 8, 9.2, true,
 'Freight activity by mode, ton-miles, revenue per ton-mile, productivity trends'),

('NHTSA Fatality Analysis Reporting System',
 'Transportation Data Sources Master Reference', 'National Highway Traffic Safety Administration',
 'government_database', 'trucking', 'Safety Research', 'api',
 2024, 'annual', 9, 9.4, true,
 'Fatal crash microdata including truck involvement, driver factors, road conditions'),

('Census Bureau Annual Survey of Motor Freight Transportation',
 'Transportation Data Sources Master Reference', 'U.S. Census Bureau',
 'government_database', 'trucking', 'Operational Costs', 'api',
 2023, 'annual', 8, 9.0, true,
 'Revenue, expenses, mileage, and fleet size data for for-hire trucking establishments'),

-- ── Fuel Benchmark Source References ────────────────────────────────────────
('OPIS Diesel Rack Price Index',
 'Fuel Benchmark Source References', 'Oil Price Information Service',
 'market_data', 'trucking', 'Fuel Benchmarking', 'api',
 2024, 'daily', 10, 9.3, true,
 'Wholesale rack diesel prices by terminal and region, used for contract benchmarking'),

('Argus US Diesel Market Report',
 'Fuel Benchmark Source References', 'Argus Media',
 'market_data', 'trucking', 'Fuel Benchmarking', 'pdf',
 2024, 'weekly', 9, 8.8, true,
 'Spot and forward diesel price assessments including ULSD differentials'),

('NACS Fuel Price Data',
 'Fuel Benchmark Source References', 'National Association of Convenience Stores',
 'market_data', 'trucking', 'Fuel Benchmarking', 'api',
 2024, 'weekly', 8, 8.5, true,
 'Retail diesel and gasoline prices tracked at the station level nationally'),

('Renewable Fuels Association Ethanol Pricing',
 'Fuel Benchmark Source References', 'Renewable Fuels Association',
 'market_data', 'trucking', 'Renewable Diesel', 'api',
 2024, 'weekly', 7, 8.2, true,
 'Ethanol spot prices, blend wall data, and blender credit tracking'),

('DOE Clean Cities Alternative Fuel Price Report',
 'Fuel Benchmark Source References', 'U.S. Department of Energy',
 'government_database', 'trucking', 'EV Readiness', 'api',
 2024, 'quarterly', 8, 9.0, true,
 'CNG, LNG, propane, hydrogen, and electricity prices vs. diesel on energy-equivalent basis'),

-- ── Production UX / QA Checklists ───────────────────────────────────────────
('TBHI Platform UX Acceptance Checklist',
 'Production UX / QA Checklists', 'TBHI Internal',
 'checklist', 'all_modes', 'Strategic Risk', 'docx',
 2024, 'on_demand', 6, 9.5, true,
 'Production UX acceptance criteria for all platform modules and user role flows'),

('Benchmark Data Quality QA Checklist',
 'Production UX / QA Checklists', 'TBHI Internal',
 'checklist', 'all_modes', 'Strategic Risk', 'docx',
 2024, 'on_demand', 8, 9.5, true,
 'QA protocol for validating benchmark data ingestion, normalization, and scoring accuracy'),

('Report Engine Output QA Checklist',
 'Production UX / QA Checklists', 'TBHI Internal',
 'checklist', 'all_modes', 'Strategic Risk', 'docx',
 2024, 'on_demand', 7, 9.3, true,
 'Section-by-section review checklist for TBHI Executive Assessment reports'),

('Client Portal Readiness Checklist',
 'Production UX / QA Checklists', 'TBHI Internal',
 'checklist', 'all_modes', 'Strategic Risk', 'docx',
 2024, 'on_demand', 7, 9.3, true,
 'Pre-launch validation of client portal access, data visibility, and workflow triggers'),

-- ── Software Validation / Senior Development Checklists ──────────────────────
('TBHI Full-Stack Development Standards Checklist',
 'Software Validation / Senior Development Checklists', 'TBHI Internal',
 'checklist', 'all_modes', 'Strategic Risk', 'docx',
 2024, 'on_demand', 6, 9.8, true,
 'Senior developer review standards for React/Supabase code quality, security, and performance'),

('Supabase RLS & Security Validation Checklist',
 'Software Validation / Senior Development Checklists', 'TBHI Internal',
 'checklist', 'all_modes', 'Strategic Risk', 'docx',
 2024, 'on_demand', 7, 9.8, true,
 'Row-level security policy audit and penetration testing protocol for all tables'),

('Edge Function Deployment & CORS Validation Checklist',
 'Software Validation / Senior Development Checklists', 'TBHI Internal',
 'checklist', 'all_modes', 'Strategic Risk', 'docx',
 2024, 'on_demand', 7, 9.7, true,
 'Pre-deployment checklist for Supabase edge functions including CORS, JWT, and error handling'),

('Data Pipeline Integration Test Checklist',
 'Software Validation / Senior Development Checklists', 'TBHI Internal',
 'checklist', 'all_modes', 'Strategic Risk', 'docx',
 2024, 'on_demand', 8, 9.6, true,
 'End-to-end integration test protocol for the benchmark import pipeline through report engine');
