-- ── FMCSA Import Profiles ────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS fmcsa_import_profiles (
  profile_id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  source_name         text NOT NULL,
  dataset_name        text NOT NULL,
  file_pattern        text,
  expected_columns_json jsonb,
  dataset_type        text NOT NULL CHECK (dataset_type IN ('crash','basic_measure','inspection_summary','violation_safety')),
  transportation_mode text,
  tbhi_category       text,
  import_priority     int NOT NULL DEFAULT 5,
  active_status       boolean NOT NULL DEFAULT true,
  created_at          timestamptz NOT NULL DEFAULT now(),
  updated_at          timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE fmcsa_import_profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "select_fmcsa_import_profiles" ON fmcsa_import_profiles FOR SELECT TO authenticated USING (true);
CREATE POLICY "insert_fmcsa_import_profiles" ON fmcsa_import_profiles FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "update_fmcsa_import_profiles" ON fmcsa_import_profiles FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "delete_fmcsa_import_profiles" ON fmcsa_import_profiles FOR DELETE TO authenticated USING (true);

-- ── FMCSA Crash Facts ─────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS fmcsa_crash_facts (
  crash_id                    uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  source_file_id              uuid,
  report_state                text,
  report_number               text,
  dot_number                  text NOT NULL,
  report_date                 date,
  hazmat_released             boolean,
  citation_issued_desc        text,
  tow_away                    boolean,
  injuries                    int,
  fatalities                  int,
  light_condition_desc        text,
  weather_condition_desc      text,
  road_surface_condition_desc text,
  access_control_desc         text,
  trafficway_desc             text,
  time_weight                 numeric,
  severity_weight             numeric,
  not_preventable             boolean,
  vehicle_license_state       text,
  vehicle_id_number           text,
  dq_dot_missing              boolean NOT NULL DEFAULT false,
  dq_date_missing             boolean NOT NULL DEFAULT false,
  dq_duplicate_flag           boolean NOT NULL DEFAULT false,
  created_at                  timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE fmcsa_crash_facts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "select_fmcsa_crash_facts" ON fmcsa_crash_facts FOR SELECT TO authenticated USING (true);
CREATE POLICY "insert_fmcsa_crash_facts" ON fmcsa_crash_facts FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "update_fmcsa_crash_facts" ON fmcsa_crash_facts FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "delete_fmcsa_crash_facts" ON fmcsa_crash_facts FOR DELETE TO authenticated USING (true);

CREATE INDEX IF NOT EXISTS idx_fmcsa_crash_dot ON fmcsa_crash_facts(dot_number);
CREATE INDEX IF NOT EXISTS idx_fmcsa_crash_date ON fmcsa_crash_facts(report_date);
CREATE UNIQUE INDEX IF NOT EXISTS idx_fmcsa_crash_dedup ON fmcsa_crash_facts(dot_number, report_number) WHERE report_number IS NOT NULL;

-- ── FMCSA BASIC Measure Facts ─────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS fmcsa_basic_measure_facts (
  measure_id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  source_file_id              uuid,
  dot_number                  text NOT NULL,
  veh_maint_ac                numeric,
  veh_maint_measure           numeric,
  contr_subst_ac              numeric,
  contr_subst_measure         numeric,
  driv_fit_ac                 numeric,
  driv_fit_measure            numeric,
  hos_driv_ac                 numeric,
  hos_driv_measure            numeric,
  unsafe_driv_ac              numeric,
  unsafe_driv_measure         numeric,
  insp_total                  int,
  driver_insp_total           int,
  vehicle_insp_total          int,
  driver_oos_insp_total       int,
  vehicle_oos_insp_total      int,
  hos_driv_insp_w_viol        int,
  unsafe_driv_insp_w_viol     int,
  driv_fit_insp_w_viol        int,
  contr_subst_insp_w_viol     int,
  veh_maint_insp_w_viol       int,
  dq_dot_missing              boolean NOT NULL DEFAULT false,
  dq_oos_exceeds_insp         boolean NOT NULL DEFAULT false,
  dq_viol_exceeds_insp        boolean NOT NULL DEFAULT false,
  dq_missing_denominator      boolean NOT NULL DEFAULT false,
  created_at                  timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE fmcsa_basic_measure_facts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "select_fmcsa_basic_facts" ON fmcsa_basic_measure_facts FOR SELECT TO authenticated USING (true);
CREATE POLICY "insert_fmcsa_basic_facts" ON fmcsa_basic_measure_facts FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "update_fmcsa_basic_facts" ON fmcsa_basic_measure_facts FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "delete_fmcsa_basic_facts" ON fmcsa_basic_measure_facts FOR DELETE TO authenticated USING (true);

CREATE INDEX IF NOT EXISTS idx_fmcsa_basic_dot ON fmcsa_basic_measure_facts(dot_number);
