-- Phase 14: Indicator Dictionary Enhancement
-- Add 12 new structured columns to indicator_dictionary

ALTER TABLE indicator_dictionary
  -- Rich formula decomposition
  ADD COLUMN IF NOT EXISTS kpi_definition        text,
  ADD COLUMN IF NOT EXISTS numerator             text,
  ADD COLUMN IF NOT EXISTS denominator           text,

  -- Directionality: higher_is_better | lower_is_better | target_value
  ADD COLUMN IF NOT EXISTS directionality        text DEFAULT 'higher_is_better',

  -- Applicable transport modes (array — null means all modes)
  ADD COLUMN IF NOT EXISTS applicable_modes      text[],

  -- Ordered list of preferred data sources: api_integrations source_codes
  ADD COLUMN IF NOT EXISTS source_priority       text[],

  -- How the raw value is adjusted before benchmarking
  -- e.g. per_mile | per_vehicle | per_driver | per_revenue_dollar | none
  ADD COLUMN IF NOT EXISTS exposure_basis        text DEFAULT 'none',

  -- Whether a peer group (size/mode/region) is mandatory for meaningful benchmark
  ADD COLUMN IF NOT EXISTS peer_group_required   boolean NOT NULL DEFAULT false,

  -- Which TBHI scoring domain this feeds into
  ADD COLUMN IF NOT EXISTS scoring_domain        text,

  -- Granularity of benchmark data needed: national | regional | state | msa | peer_group
  ADD COLUMN IF NOT EXISTS benchmark_grain       text DEFAULT 'national',

  -- Minimum data quality score (0-100) required before using this KPI in scoring
  ADD COLUMN IF NOT EXISTS data_quality_required integer NOT NULL DEFAULT 60,

  -- Scoring weight as a fraction of the scoring_domain total (0.0 – 1.0)
  -- Replaces/supplements weight_in_index for domain-aware weighting
  ADD COLUMN IF NOT EXISTS scoring_weight        numeric(6,4) DEFAULT 0.0;

-- Check constraints
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'indicator_dictionary_directionality_check'
  ) THEN
    ALTER TABLE indicator_dictionary ADD CONSTRAINT indicator_dictionary_directionality_check
      CHECK (directionality IN ('higher_is_better','lower_is_better','target_value','neutral'));
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'indicator_dictionary_benchmark_grain_check'
  ) THEN
    ALTER TABLE indicator_dictionary ADD CONSTRAINT indicator_dictionary_benchmark_grain_check
      CHECK (benchmark_grain IN ('national','regional','state','msa','peer_group'));
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'indicator_dictionary_exposure_basis_check'
  ) THEN
    ALTER TABLE indicator_dictionary ADD CONSTRAINT indicator_dictionary_exposure_basis_check
      CHECK (exposure_basis IN ('per_mile','per_vehicle','per_driver','per_revenue_dollar','per_shipment','per_load','none'));
  END IF;
END $$;

-- Index for common filter paths
CREATE INDEX IF NOT EXISTS idx_indicator_dict_scoring_domain  ON indicator_dictionary(scoring_domain);
CREATE INDEX IF NOT EXISTS idx_indicator_dict_benchmark_grain ON indicator_dictionary(benchmark_grain);
CREATE INDEX IF NOT EXISTS idx_indicator_dict_directionality  ON indicator_dictionary(directionality);
