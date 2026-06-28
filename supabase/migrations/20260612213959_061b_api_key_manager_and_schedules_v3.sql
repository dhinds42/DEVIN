-- Re-point api_key_manager.source_id FK to api_integrations
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_constraint c
    JOIN pg_class cl ON cl.oid = c.confrelid
    WHERE c.conname = 'api_key_manager_source_id_fkey'
    AND cl.relname = 'data_source_catalog'
  ) THEN
    ALTER TABLE api_key_manager DROP CONSTRAINT api_key_manager_source_id_fkey;
    ALTER TABLE api_key_manager ADD CONSTRAINT api_key_manager_source_id_fkey
      FOREIGN KEY (source_id) REFERENCES api_integrations(id) ON DELETE CASCADE;
  END IF;
END $$;

-- Seed api_key_manager entries for all 12 sources
INSERT INTO api_key_manager (source_id, provider_name, secret_name, status, notes)
SELECT
  ai.id,
  ai.display_name,
  CASE ai.source_code
    WHEN 'FMCSA'  THEN 'FMCSA_API_KEY'
    WHEN 'BLS'    THEN 'BLS_API_KEY'
    WHEN 'FRED'   THEN 'FRED_API_KEY'
    WHEN 'CENSUS' THEN 'CENSUS_API_KEY'
    WHEN 'BEA'    THEN 'BEA_API_KEY'
    WHEN 'NHTSA'  THEN 'NHTSA_API_KEY'
    WHEN 'BTS'    THEN 'BTS_API_KEY'
    WHEN 'FAA'    THEN 'FAA_API_KEY'
    WHEN 'FHWA'   THEN 'FHWA_API_KEY'
    WHEN 'MARAD'  THEN 'MARAD_API_KEY'
    WHEN 'PHMSA'  THEN 'PHMSA_API_KEY'
    WHEN 'STB'    THEN 'STB_API_KEY'
    ELSE upper(ai.source_code) || '_API_KEY'
  END,
  'pending',
  CASE
    WHEN ai.requires_api_key = false
      THEN 'No API key required — public endpoint. No secrets configuration needed.'
    ELSE 'Add to Supabase Edge Function secrets as ' || upper(ai.source_code) || '_API_KEY'
  END
FROM api_integrations ai
WHERE NOT EXISTS (
  SELECT 1 FROM api_key_manager k WHERE k.source_id = ai.id
)
AND ai.source_code IN ('FMCSA','BLS','FRED','CENSUS','BEA','NHTSA','BTS','FAA','FHWA','MARAD','PHMSA','STB');

-- Seed api_schedules for all 12 sources
-- 'quarterly' is not a valid run_frequency value; map it to 'monthly'
INSERT INTO api_schedules (api_id, run_frequency, cron_expression, next_run, status, run_count, failure_count)
SELECT
  ai.id,
  CASE
    WHEN ai.update_frequency IN ('hourly','daily','weekly','monthly','on_demand') THEN ai.update_frequency
    ELSE 'monthly'
  END,
  CASE
    WHEN ai.update_frequency = 'hourly'   THEN '0 * * * *'
    WHEN ai.update_frequency = 'daily'    THEN '0 5 * * *'
    WHEN ai.update_frequency = 'weekly'   THEN '0 5 * * 1'
    ELSE '0 5 1 * *'
  END,
  (now() + interval '1 day')::timestamptz,
  'active',
  0,
  0
FROM api_integrations ai
WHERE NOT EXISTS (
  SELECT 1 FROM api_schedules s WHERE s.api_id = ai.id
)
AND ai.source_code IN ('FMCSA','BLS','FRED','CENSUS','BEA','NHTSA','BTS','FAA','FHWA','MARAD','PHMSA','STB');
