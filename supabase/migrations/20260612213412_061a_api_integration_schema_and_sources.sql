-- Phase 9 (061a): Extend api_integrations + seed all 12 government sources

-- ── Schema extensions ────────────────────────────────────────────────────────
ALTER TABLE api_integrations
  ADD COLUMN IF NOT EXISTS category              text DEFAULT 'Government',
  ADD COLUMN IF NOT EXISTS auth_type             text DEFAULT 'api_key',
  ADD COLUMN IF NOT EXISTS requires_api_key      boolean DEFAULT true,
  ADD COLUMN IF NOT EXISTS endpoints             jsonb DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS transport_mode_tags   text[] DEFAULT ARRAY['all']::text[],
  ADD COLUMN IF NOT EXISTS benchmark_categories  text[] DEFAULT ARRAY[]::text[],
  ADD COLUMN IF NOT EXISTS retry_max_attempts    integer DEFAULT 3,
  ADD COLUMN IF NOT EXISTS retry_backoff_seconds integer DEFAULT 30,
  ADD COLUMN IF NOT EXISTS consecutive_failures  integer DEFAULT 0,
  ADD COLUMN IF NOT EXISTS last_error_at         timestamp with time zone,
  ADD COLUMN IF NOT EXISTS data_format           text DEFAULT 'json',
  ADD COLUMN IF NOT EXISTS rate_limit_per_day    integer DEFAULT 1000,
  ADD COLUMN IF NOT EXISTS benchmark_route       text DEFAULT 'benchmark_acquisition';

-- ── Upsert existing 6 sources with full metadata ─────────────────────────────

UPDATE api_integrations SET
  category           = 'Safety & Regulatory',
  auth_type          = 'api_key',
  requires_api_key   = true,
  update_frequency   = 'daily',
  rate_limit_per_day = 5000,
  transport_mode_tags = ARRAY['trucking','flatbed','tanker','refrigerated','dry_van','ltl','intermodal','heavy_haul','hazmat','oversized','auto_transport'],
  benchmark_categories = ARRAY['safety','compliance','operations','fleet'],
  benchmark_route    = 'benchmark_acquisition',
  retry_max_attempts = 3,
  retry_backoff_seconds = 60,
  data_format        = 'json',
  description        = 'Federal Motor Carrier Safety Administration — carrier safety ratings, CSA BASIC scores, inspection history, crash data, and registration records for all DOT-registered motor carriers.',
  endpoints = '[
    {"name":"Carrier Search","path":"/carriers/{dot_number}","method":"GET","description":"Full carrier profile by DOT number including safety rating and operating authority","params":["dot_number","webKey"]},
    {"name":"CSA BASIC Scores","path":"/carriers/{dot_number}/basics","method":"GET","description":"SMS BASIC percentile scores across all 7 safety categories","params":["dot_number","webKey"]},
    {"name":"Carrier Crashes","path":"/carriers/{dot_number}/crashes","method":"GET","description":"Crash history with severity, fault, and citation data","params":["dot_number","webKey"]},
    {"name":"Carrier Inspections","path":"/carriers/{dot_number}/inspections","method":"GET","description":"Inspection history with violation codes and out-of-service rates","params":["dot_number","webKey"]},
    {"name":"Carrier Violations","path":"/carriers/{dot_number}/violations","method":"GET","description":"Full violation history with BASIC category assignments","params":["dot_number","webKey"]},
    {"name":"Authority Search","path":"/carriers/{dot_number}/authority","method":"GET","description":"Operating authority status (active, revoked, pending)","params":["dot_number","webKey"]}
  ]'::jsonb,
  config = '{"api_key":"","api_key_param":"webKey","rate_limit_per_day":5000,"requires_key":true,"base_path":"/qc/services","response_format":"json"}'
WHERE source_code = 'FMCSA';

UPDATE api_integrations SET
  category           = 'Labor & Workforce',
  auth_type          = 'api_key',
  requires_api_key   = true,
  update_frequency   = 'monthly',
  rate_limit_per_day = 500,
  transport_mode_tags = ARRAY['all'],
  benchmark_categories = ARRAY['workforce','financial','operations'],
  benchmark_route    = 'benchmark_acquisition',
  retry_max_attempts = 3,
  retry_backoff_seconds = 30,
  data_format        = 'json',
  description        = 'Bureau of Labor Statistics — employment, wages, turnover, and occupational injury rates for the transportation and warehousing sector (NAICS 48-49).',
  endpoints = '[
    {"name":"Series Data","path":"/timeseries/data","method":"POST","description":"Retrieve time-series data for one or more BLS series IDs","params":["seriesid","startyear","endyear","registrationkey"]},
    {"name":"Occupation Data","path":"/oes/special.requests/oessrci","method":"GET","description":"Occupational employment and wage statistics for truck drivers (SOC 53-3030)","params":["registrationkey"]},
    {"name":"Turnover Rate","path":"/timeseries/data","method":"POST","description":"JOLTS quit rate and layoff rate for transportation sector","params":["seriesid","registrationkey"]},
    {"name":"Injury & Illness","path":"/timeseries/data","method":"POST","description":"Injury and illness incidence rates for motor carrier operations","params":["seriesid","registrationkey"]},
    {"name":"Employment Cost Index","path":"/timeseries/data","method":"POST","description":"Employment cost index trends for private transportation workers","params":["seriesid","registrationkey"]}
  ]'::jsonb,
  config = '{"api_key":"","rate_limit_per_day":500,"requires_key":true,"default_series":["CEU4300000001","JTU4800000000","PCU484484"]}'
WHERE source_code = 'BLS';

UPDATE api_integrations SET
  category           = 'Economic & Macro',
  auth_type          = 'api_key',
  requires_api_key   = true,
  update_frequency   = 'daily',
  rate_limit_per_day = 1000,
  transport_mode_tags = ARRAY['all'],
  benchmark_categories = ARRAY['financial','operations','growth_readiness'],
  benchmark_route    = 'benchmark_acquisition',
  retry_max_attempts = 3,
  retry_backoff_seconds = 30,
  data_format        = 'json',
  description        = 'Federal Reserve Bank of St. Louis — macroeconomic indicators including fuel prices, interest rates, inflation, freight volumes, and GDP growth affecting carrier financial health.',
  endpoints = '[
    {"name":"Series Observations","path":"/series/observations","method":"GET","description":"Historical and real-time observations for any FRED economic series","params":["series_id","api_key","file_type","observation_start","observation_end"]},
    {"name":"Diesel Price Index","path":"/series/observations","method":"GET","description":"Weekly US on-highway diesel fuel price (GASDESW)","params":["series_id=GASDESW","api_key","file_type=json"]},
    {"name":"Freight Volume Index","path":"/series/observations","method":"GET","description":"Cass Freight Index and freight car loadings (TRFVOLUSM227SFWA)","params":["series_id","api_key","file_type=json"]},
    {"name":"Fed Funds Rate","path":"/series/observations","method":"GET","description":"Federal funds effective rate for financing cost benchmarking","params":["series_id=FEDFUNDS","api_key","file_type=json"]},
    {"name":"CPI Inflation","path":"/series/observations","method":"GET","description":"Consumer Price Index for maintenance and parts cost inflation","params":["series_id=CPIAUCSL","api_key","file_type=json"]},
    {"name":"Unemployment Rate","path":"/series/observations","method":"GET","description":"National unemployment rate for driver availability context","params":["series_id=UNRATE","api_key","file_type=json"]}
  ]'::jsonb,
  config = '{"api_key":"","requires_key":true,"default_series":["GASREGCOVW","DCOILWTICO","CPIAUCSL","UNRATE","TRFVOLUSM227SFWA","FEDFUNDS","GASDESW"]}'
WHERE source_code = 'FRED';

UPDATE api_integrations SET
  category           = 'Economic & Macro',
  auth_type          = 'api_key',
  requires_api_key   = true,
  update_frequency   = 'monthly',
  rate_limit_per_day = 500,
  transport_mode_tags = ARRAY['all'],
  benchmark_categories = ARRAY['financial','growth_readiness','customer_performance'],
  benchmark_route    = 'benchmark_acquisition',
  retry_max_attempts = 3,
  retry_backoff_seconds = 30,
  data_format        = 'json',
  description        = 'US Census Bureau — freight shipment data, business counts by NAICS code, revenue statistics, and geographic market data for the trucking and transportation industry.',
  endpoints = '[
    {"name":"Commodity Flow Survey","path":"/2017/cfs","method":"GET","description":"Freight flows by mode, commodity, and origin-destination pair","params":["get","for","key"]},
    {"name":"County Business Patterns","path":"/2021/cbp","method":"GET","description":"Establishment counts and employment by NAICS 484 (Truck Transportation)","params":["get","for","NAICS2017","key"]},
    {"name":"Economic Census","path":"/2017/ecnbasic","method":"GET","description":"Revenue and payroll data for trucking establishments by geography","params":["get","for","NAICS2017","key"]},
    {"name":"ZIP Business Patterns","path":"/2021/zbp","method":"GET","description":"ZIP-level carrier density for route analysis","params":["get","for","NAICS2017","key"]},
    {"name":"Trade Statistics","path":"/2022/asm/state","method":"GET","description":"Manufacturing shipment values by state for freight demand modeling","params":["get","for","key"]}
  ]'::jsonb,
  config = '{"api_key":"","requires_key":true,"default_dataset":"ecnbasic","naics_code":"484"}'
WHERE source_code = 'CENSUS';

UPDATE api_integrations SET
  category           = 'Economic & Macro',
  auth_type          = 'api_key',
  requires_api_key   = true,
  update_frequency   = 'monthly',
  rate_limit_per_day = 1000,
  transport_mode_tags = ARRAY['all'],
  benchmark_categories = ARRAY['financial','growth_readiness'],
  benchmark_route    = 'benchmark_acquisition',
  retry_max_attempts = 3,
  retry_backoff_seconds = 30,
  data_format        = 'json',
  description        = 'Bureau of Economic Analysis — GDP by industry, transportation output indices, and personal consumption expenditures affecting freight demand and carrier revenue trends.',
  endpoints = '[
    {"name":"GDP by Industry","path":"/","method":"GET","description":"Real GDP and value-added by transportation and warehousing sector","params":["UserID","method=GetData","datasetname=GDPbyIndustry","Year","Industry","TableID","Frequency","ResultFormat=JSON"]},
    {"name":"Industry Accounts","path":"/","method":"GET","description":"Output, employment, and labor productivity for NAICS 48-49","params":["UserID","method=GetData","datasetname=GdpByIndustry","ResultFormat=JSON"]},
    {"name":"Regional Data","path":"/","method":"GET","description":"State-level GDP and personal income for regional freight market sizing","params":["UserID","method=GetData","datasetname=Regional","TableName=SAGDP2N","ResultFormat=JSON"]},
    {"name":"International Trade","path":"/","method":"GET","description":"Import/export trade flows affecting cross-border freight volumes","params":["UserID","method=GetData","datasetname=ITA","ResultFormat=JSON"]}
  ]'::jsonb,
  config = '{"api_key":"","user_id":"","requires_key":true,"result_format":"JSON"}'
WHERE source_code = 'BEA';

UPDATE api_integrations SET
  category           = 'Safety & Regulatory',
  auth_type          = 'none',
  requires_api_key   = false,
  update_frequency   = 'weekly',
  rate_limit_per_day = 2000,
  transport_mode_tags = ARRAY['trucking','flatbed','tanker','refrigerated','dry_van','ltl','heavy_haul','hazmat','auto_transport'],
  benchmark_categories = ARRAY['safety','fleet','compliance'],
  benchmark_route    = 'benchmark_acquisition',
  retry_max_attempts = 3,
  retry_backoff_seconds = 15,
  data_format        = 'json',
  description        = 'National Highway Traffic Safety Administration — vehicle safety ratings, crash test data, recall information, and defect investigations for commercial vehicle fleet management.',
  endpoints = '[
    {"name":"Vehicle Complaints","path":"/complaints/complaintsByVehicle","method":"GET","description":"Consumer complaints by vehicle year, make, model for fleet safety monitoring","params":["modelYear","make","model"]},
    {"name":"Safety Ratings","path":"/SafetyRatings","method":"GET","description":"NHTSA 5-star safety ratings for commercial vehicle makes and models","params":["modelYear","make","model"]},
    {"name":"Recalls","path":"/recalls/recallsByVehicle","method":"GET","description":"Open and closed recalls by vehicle — critical for fleet compliance tracking","params":["modelYear","make","model"]},
    {"name":"Defect Investigations","path":"/complaints/complaintsByVehicle","method":"GET","description":"Active NHTSA defect investigations affecting commercial vehicle fleets","params":["modelYear","make","model"]},
    {"name":"Crash Data","path":"/crashes","method":"GET","description":"Fatal crash data from FARS database for route risk modeling","params":["year","state"]}
  ]'::jsonb,
  config = '{"requires_key":false,"api_key":"","rate_limit_per_day":2000}'
WHERE source_code = 'NHTSA';

-- ── Insert 6 missing sources ──────────────────────────────────────────────────

INSERT INTO api_integrations (
  source_code, display_name, description, api_base_url, documentation_url,
  category, auth_type, requires_api_key, update_frequency, rate_limit_per_day,
  transport_mode_tags, benchmark_categories, benchmark_route,
  retry_max_attempts, retry_backoff_seconds, data_format, status,
  schedule_enabled, schedule_interval_hours, config, endpoints
) VALUES

-- BTS: Bureau of Transportation Statistics
(
  'BTS', 'BTS (Bureau of Transportation Statistics)',
  'Bureau of Transportation Statistics — freight tonnage, transportation infrastructure data, modal performance metrics, and the Freight Transportation Services Index (FTSI) covering all commercial transport modes.',
  'https://www.bts.gov/api',
  'https://www.bts.gov/browse-statistical-products-and-data/freight-facts-figures',
  'Transport Statistics', 'none', false, 'monthly', 500,
  ARRAY['all'],
  ARRAY['operations','fleet','benchmark_comparison'],
  'benchmark_acquisition', 3, 30, 'json', 'inactive', false, 168,
  '{"requires_key":false,"api_key":"","api_format":"json"}'::jsonb,
  '[
    {"name":"Freight Index (FTSI)","path":"/freight/ftsi","method":"GET","description":"Monthly Freight Transportation Services Index — headline benchmark for sector activity","params":["year","month","mode"]},
    {"name":"Ton-Miles by Mode","path":"/freight/ton_miles","method":"GET","description":"Annual freight ton-miles by transportation mode (truck, rail, air, water, pipeline)","params":["year","mode"]},
    {"name":"Average Haul","path":"/freight/average_haul","method":"GET","description":"Average haul distance by freight mode for route efficiency benchmarking","params":["year","mode"]},
    {"name":"On-Time Performance","path":"/aviation/ontime","method":"GET","description":"Air carrier on-time statistics — comparable baseline for other modes","params":["year","month","carrier"]},
    {"name":"Infrastructure Data","path":"/infrastructure","method":"GET","description":"Highway, port, and intermodal facility capacity and usage data","params":["year","state","type"]}
  ]'::jsonb
),

-- FAA: Federal Aviation Administration (for air freight carriers)
(
  'FAA', 'FAA (Federal Aviation Administration)',
  'Federal Aviation Administration — air carrier safety data, aircraft registration, and air cargo statistics for carriers operating in air freight or intermodal air segments.',
  'https://api.faa.gov',
  'https://www.faa.gov/data_research/aviation_data_statistics',
  'Safety & Regulatory', 'api_key', true, 'weekly', 1000,
  ARRAY['air_freight','intermodal'],
  ARRAY['safety','compliance','fleet'],
  'benchmark_acquisition', 3, 30, 'json', 'inactive', false, 168,
  '{"api_key":"","requires_key":true,"api_key_header":"x-api-key"}'::jsonb,
  '[
    {"name":"Aircraft Registration","path":"/aircraft/registration","method":"GET","description":"FAA aircraft registration database — fleet ownership and airworthiness","params":["N-Number","api-key"]},
    {"name":"Air Carrier Stats","path":"/air_carrier_statistics","method":"GET","description":"Scheduled air carrier traffic statistics by airline and airport","params":["year","month","carrier_id","api-key"]},
    {"name":"Safety Data","path":"/safety/incidents","method":"GET","description":"Aviation safety incident and accident records from ASRS","params":["year","operator","api-key"]},
    {"name":"Airport Delays","path":"/airport_delays","method":"GET","description":"Real-time and historical airport delay data for logistics planning","params":["airport","api-key"]},
    {"name":"Air Cargo Volumes","path":"/cargo","method":"GET","description":"Air cargo tonnage and flights by carrier for freight market sizing","params":["year","carrier","api-key"]}
  ]'::jsonb
),

-- FHWA: Federal Highway Administration
(
  'FHWA', 'FHWA (Federal Highway Administration)',
  'Federal Highway Administration — highway traffic volume counts, vehicle miles traveled (VMT), road condition indices, freight corridor data, and highway performance monitoring for route optimization.',
  'https://www.fhwa.dot.gov/policyinformation',
  'https://www.fhwa.dot.gov/policyinformation/statistics.cfm',
  'Transport Statistics', 'none', false, 'monthly', 500,
  ARRAY['trucking','flatbed','tanker','dry_van','ltl','heavy_haul','oversized'],
  ARRAY['operations','fleet','benchmark_comparison'],
  'benchmark_acquisition', 3, 30, 'json', 'inactive', false, 720,
  '{"requires_key":false,"api_key":"","data_format":"json","source_type":"download"}'::jsonb,
  '[
    {"name":"Vehicle Miles Traveled","path":"/tvt/tvtmonthly.cfm","method":"GET","description":"Monthly VMT statistics by state and highway class","params":["year","month","state"]},
    {"name":"Freight Analysis Framework","path":"/freight/freight_analysis_framework","method":"GET","description":"FAF5 commodity flow data by mode, origin, destination","params":["year","commodity","mode","origin","destination"]},
    {"name":"Highway Statistics","path":"/ohpi/hss/current/pdf","method":"GET","description":"Annual highway statistics including motor fuel use and vehicle registrations","params":["year"]},
    {"name":"Traffic Volume Trends","path":"/traffic/tvt","method":"GET","description":"Monthly traffic volume trends on US highway network","params":["year","month"]},
    {"name":"NHS Performance","path":"/asset/pavement/nhsperformance","method":"GET","description":"National Highway System pavement condition for route planning","params":["year","state"]}
  ]'::jsonb
),

-- MARAD: Maritime Administration
(
  'MARAD', 'MARAD (Maritime Administration)',
  'Maritime Administration — US waterborne commerce statistics, port performance data, and maritime freight volumes for carriers with intermodal or coastal shipping operations.',
  'https://www.maritime.dot.gov/data-reports',
  'https://www.maritime.dot.gov/data-reports/data-statistics',
  'Transport Statistics', 'none', false, 'monthly', 200,
  ARRAY['maritime','intermodal','coastal'],
  ARRAY['operations','benchmark_comparison'],
  'benchmark_acquisition', 3, 60, 'json', 'inactive', false, 720,
  '{"requires_key":false,"api_key":"","data_format":"json","source_type":"download"}'::jsonb,
  '[
    {"name":"Waterborne Commerce","path":"/commerce","method":"GET","description":"US waterborne commerce statistics by port, commodity, and flag","params":["year","port","commodity"]},
    {"name":"Port Performance","path":"/port_performance","method":"GET","description":"Port call duration and vessel productivity metrics","params":["year","port"]},
    {"name":"Container Stats","path":"/containers","method":"GET","description":"Container port throughput data for intermodal planning","params":["year","port"]},
    {"name":"Vessel Arrivals","path":"/vessel_arrivals","method":"GET","description":"Vessel arrival statistics by US port and trade route","params":["year","port","flag"]}
  ]'::jsonb
),

-- PHMSA: Pipeline and Hazardous Materials Safety Administration
(
  'PHMSA', 'PHMSA (Pipeline & Hazardous Materials Safety)',
  'Pipeline and Hazardous Materials Safety Administration — hazmat incident reports, shipper and carrier registration data, and hazardous materials compliance records for tanker and hazmat carriers.',
  'https://www.phmsa.dot.gov/data-and-statistics',
  'https://www.phmsa.dot.gov/hazmat/library/data-stats/incidents',
  'Safety & Regulatory', 'none', false, 'quarterly', 200,
  ARRAY['tanker','hazmat','pipeline'],
  ARRAY['safety','compliance'],
  'benchmark_acquisition', 3, 60, 'json', 'inactive', false, 2160,
  '{"requires_key":false,"api_key":"","data_format":"json","source_type":"download"}'::jsonb,
  '[
    {"name":"Hazmat Incidents","path":"/hazmat/library/data-stats/incidents","method":"GET","description":"Hazardous materials transportation incident reports by carrier and commodity","params":["year","mode","state"]},
    {"name":"Carrier Registration","path":"/registration","method":"GET","description":"PHMSA hazmat carrier registration and certification status","params":["registration_number"]},
    {"name":"Enforcement Actions","path":"/enforcement","method":"GET","description":"PHMSA enforcement actions and civil penalties against carriers","params":["year","carrier","mode"]},
    {"name":"Training Requirements","path":"/training","method":"GET","description":"Hazmat employee training requirement updates by commodity class","params":["commodity_class","year"]},
    {"name":"Incident Statistics","path":"/hazmat/library/data-stats","method":"GET","description":"Aggregate hazmat incident statistics by mode and commodity category","params":["year","mode"]}
  ]'::jsonb
),

-- STB: Surface Transportation Board
(
  'STB', 'STB (Surface Transportation Board)',
  'Surface Transportation Board — rail freight rate data, carload waybill statistics, railroad performance metrics, and intermodal switching data relevant to intermodal and rail-dependent carriers.',
  'https://www.stb.gov/reports-data',
  'https://www.stb.gov/reports-data/economic-data',
  'Transport Statistics', 'none', false, 'monthly', 200,
  ARRAY['intermodal','rail'],
  ARRAY['operations','financial','benchmark_comparison'],
  'benchmark_acquisition', 3, 60, 'json', 'inactive', false, 720,
  '{"requires_key":false,"api_key":"","data_format":"json","source_type":"download"}'::jsonb,
  '[
    {"name":"Carload Waybill Sample","path":"/reports-data/carload-waybill-data","method":"GET","description":"Rail freight rates and movements by commodity, origin, and destination","params":["year","commodity_code"]},
    {"name":"Railroad Performance","path":"/reports-data/railroad-performance-measures","method":"GET","description":"Weekly railroad velocity, dwell time, and terminal performance metrics","params":["year","week","railroad"]},
    {"name":"Freight Statistics","path":"/reports-data/economic-data","method":"GET","description":"Annual railroad revenue, ton-miles, and equipment utilisation","params":["year","railroad"]},
    {"name":"Rate Reasonableness","path":"/cases/rate-cases","method":"GET","description":"Rate reasonableness proceedings and decisions affecting shipper costs","params":["year","docket"]},
    {"name":"Intermodal Data","path":"/reports-data/intermodal","method":"GET","description":"Intermodal unit loadings and switching statistics by carrier","params":["year","month","railroad"]}
  ]'::jsonb
)

ON CONFLICT (source_code) DO NOTHING;
