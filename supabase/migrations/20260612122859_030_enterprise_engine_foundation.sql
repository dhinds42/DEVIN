-- ═══════════════════════════════════════════════════════
-- 030: Enterprise Engine Foundation — all missing tables
-- ═══════════════════════════════════════════════════════

-- ── Question Bank ──────────────────────────────────────
CREATE TABLE IF NOT EXISTS question_bank (
  id                    uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  question_text         text NOT NULL,
  question_type         text NOT NULL DEFAULT 'text'
                        CHECK (question_type IN ('text','number','boolean','select','multi_select','date','file','scale','textarea','yes_no')),
  category              text,
  subcategory           text,
  section_id            uuid,
  transportation_mode_id uuid REFERENCES transportation_modes(id),
  applies_to_all_modes  boolean NOT NULL DEFAULT true,
  options               jsonb,
  validation            jsonb,
  help_text             text,
  scoring_weight        numeric DEFAULT 1.0,
  sort_order            integer DEFAULT 0,
  tags                  text[],
  is_active             boolean NOT NULL DEFAULT true,
  created_by            uuid REFERENCES profiles(id),
  created_at            timestamptz NOT NULL DEFAULT now(),
  updated_at            timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE question_bank ENABLE ROW LEVEL SECURITY;
CREATE POLICY "admin_all_qb"       ON question_bank FOR ALL TO authenticated USING (EXISTS (SELECT 1 FROM profiles WHERE id=auth.uid() AND role IN ('admin','consultant')));
CREATE POLICY "client_read_qb"     ON question_bank FOR SELECT TO authenticated USING (is_active = true);

-- ── Questionnaire Sections ─────────────────────────────
CREATE TABLE IF NOT EXISTS questionnaire_sections (
  id                    uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name                  text NOT NULL,
  description           text,
  transportation_mode_id uuid REFERENCES transportation_modes(id),
  applies_to_all_modes  boolean NOT NULL DEFAULT true,
  sort_order            integer DEFAULT 0,
  icon                  text,
  is_required           boolean NOT NULL DEFAULT true,
  is_active             boolean NOT NULL DEFAULT true,
  created_at            timestamptz NOT NULL DEFAULT now(),
  updated_at            timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE questionnaire_sections ENABLE ROW LEVEL SECURITY;
CREATE POLICY "admin_all_qs"   ON questionnaire_sections FOR ALL TO authenticated USING (EXISTS (SELECT 1 FROM profiles WHERE id=auth.uid() AND role IN ('admin','consultant')));
CREATE POLICY "client_read_qs" ON questionnaire_sections FOR SELECT TO authenticated USING (is_active = true);

-- ── Assessment Answers ─────────────────────────────────
CREATE TABLE IF NOT EXISTS assessment_answers (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  assessment_id uuid NOT NULL REFERENCES assessments(id) ON DELETE CASCADE,
  question_id   uuid NOT NULL REFERENCES question_bank(id),
  section_id    uuid REFERENCES questionnaire_sections(id),
  answer_value  text,
  answer_json   jsonb,
  score         numeric,
  answered_by   uuid REFERENCES profiles(id),
  answered_at   timestamptz NOT NULL DEFAULT now(),
  UNIQUE(assessment_id, question_id)
);
ALTER TABLE assessment_answers ENABLE ROW LEVEL SECURITY;
CREATE POLICY "select_own_answers"  ON assessment_answers FOR SELECT  TO authenticated USING (assessment_id IN (SELECT id FROM assessments WHERE organization_id IN (SELECT organization_id FROM profiles WHERE id=auth.uid())));
CREATE POLICY "insert_own_answers"  ON assessment_answers FOR INSERT  TO authenticated WITH CHECK (answered_by = auth.uid());
CREATE POLICY "update_own_answers"  ON assessment_answers FOR UPDATE  TO authenticated USING (answered_by = auth.uid());
CREATE POLICY "delete_own_answers"  ON assessment_answers FOR DELETE  TO authenticated USING (answered_by = auth.uid());
CREATE INDEX IF NOT EXISTS idx_aa_assessment ON assessment_answers (assessment_id);

-- ── Document Requirements ──────────────────────────────
CREATE TABLE IF NOT EXISTS document_requirements (
  id                    uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name                  text NOT NULL,
  description           text,
  document_type         text NOT NULL,
  transportation_mode_id uuid REFERENCES transportation_modes(id),
  applies_to_all_modes  boolean NOT NULL DEFAULT true,
  is_required           boolean NOT NULL DEFAULT true,
  is_active             boolean NOT NULL DEFAULT true,
  sort_order            integer DEFAULT 0,
  deadline_days         integer,
  instructions          text,
  accepted_formats      text[],
  max_size_mb           integer DEFAULT 50,
  created_at            timestamptz NOT NULL DEFAULT now(),
  updated_at            timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE document_requirements ENABLE ROW LEVEL SECURITY;
CREATE POLICY "admin_all_dr"   ON document_requirements FOR ALL TO authenticated USING (EXISTS (SELECT 1 FROM profiles WHERE id=auth.uid() AND role IN ('admin','consultant')));
CREATE POLICY "client_read_dr" ON document_requirements FOR SELECT TO authenticated USING (is_active = true);

-- ── Formula Library ────────────────────────────────────
CREATE TABLE IF NOT EXISTS formula_library (
  id                    uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name                  text NOT NULL,
  slug                  text UNIQUE NOT NULL,
  description           text,
  formula_type          text NOT NULL DEFAULT 'weighted_average'
                        CHECK (formula_type IN ('weighted_average','composite','conditional','percentile','custom','sum','average')),
  expression            text,
  parameters            jsonb,
  transportation_mode_id uuid REFERENCES transportation_modes(id),
  applies_to_all_modes  boolean NOT NULL DEFAULT true,
  category              text,
  version               text DEFAULT '1.0',
  is_active             boolean NOT NULL DEFAULT true,
  created_at            timestamptz NOT NULL DEFAULT now(),
  updated_at            timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE formula_library ENABLE ROW LEVEL SECURITY;
CREATE POLICY "admin_all_fl"   ON formula_library FOR ALL TO authenticated USING (EXISTS (SELECT 1 FROM profiles WHERE id=auth.uid() AND role IN ('admin','consultant')));
CREATE POLICY "client_read_fl" ON formula_library FOR SELECT TO authenticated USING (is_active = true);

-- ── Formula Weights ────────────────────────────────────
CREATE TABLE IF NOT EXISTS formula_weights (
  id                    uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  formula_id            uuid NOT NULL REFERENCES formula_library(id) ON DELETE CASCADE,
  category              text NOT NULL,
  weight                numeric NOT NULL DEFAULT 1.0 CHECK (weight >= 0),
  transportation_mode_id uuid REFERENCES transportation_modes(id),
  is_active             boolean NOT NULL DEFAULT true,
  created_at            timestamptz NOT NULL DEFAULT now(),
  UNIQUE(formula_id, category, transportation_mode_id)
);
ALTER TABLE formula_weights ENABLE ROW LEVEL SECURITY;
CREATE POLICY "admin_all_fw"   ON formula_weights FOR ALL TO authenticated USING (EXISTS (SELECT 1 FROM profiles WHERE id=auth.uid() AND role IN ('admin','consultant')));
CREATE POLICY "client_read_fw" ON formula_weights FOR SELECT TO authenticated USING (is_active = true);

-- ── Risk Rules ─────────────────────────────────────────
CREATE TABLE IF NOT EXISTS risk_rules (
  id                    uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name                  text NOT NULL,
  description           text,
  rule_type             text NOT NULL DEFAULT 'threshold'
                        CHECK (rule_type IN ('threshold','comparison','composite','range','boolean')),
  category              text,
  transportation_mode_id uuid REFERENCES transportation_modes(id),
  applies_to_all_modes  boolean NOT NULL DEFAULT true,
  conditions            jsonb NOT NULL DEFAULT '[]',
  risk_level            text NOT NULL DEFAULT 'medium'
                        CHECK (risk_level IN ('low','medium','high','critical')),
  action                text DEFAULT 'flag'
                        CHECK (action IN ('flag','alert','block','notify')),
  is_active             boolean NOT NULL DEFAULT true,
  created_at            timestamptz NOT NULL DEFAULT now(),
  updated_at            timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE risk_rules ENABLE ROW LEVEL SECURITY;
CREATE POLICY "admin_all_rr"   ON risk_rules FOR ALL TO authenticated USING (EXISTS (SELECT 1 FROM profiles WHERE id=auth.uid() AND role IN ('admin','consultant')));
CREATE POLICY "client_read_rr" ON risk_rules FOR SELECT TO authenticated USING (is_active = true);

-- ── Recommendation Library ─────────────────────────────
CREATE TABLE IF NOT EXISTS recommendation_library (
  id                    uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title                 text NOT NULL,
  body                  text NOT NULL,
  category              text,
  transportation_mode_id uuid REFERENCES transportation_modes(id),
  applies_to_all_modes  boolean NOT NULL DEFAULT true,
  severity              text NOT NULL DEFAULT 'medium'
                        CHECK (severity IN ('low','medium','high','critical')),
  trigger_conditions    jsonb,
  action_items          text[],
  regulatory_references text[],
  estimated_impact      text,
  is_active             boolean NOT NULL DEFAULT true,
  created_at            timestamptz NOT NULL DEFAULT now(),
  updated_at            timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE recommendation_library ENABLE ROW LEVEL SECURITY;
CREATE POLICY "admin_all_rl"   ON recommendation_library FOR ALL TO authenticated USING (EXISTS (SELECT 1 FROM profiles WHERE id=auth.uid() AND role IN ('admin','consultant')));
CREATE POLICY "client_read_rl" ON recommendation_library FOR SELECT TO authenticated USING (is_active = true);

-- ── Mode Requirements ──────────────────────────────────
CREATE TABLE IF NOT EXISTS mode_requirements (
  id                    uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  transportation_mode_id uuid NOT NULL REFERENCES transportation_modes(id) ON DELETE CASCADE,
  requirement_type      text NOT NULL
                        CHECK (requirement_type IN ('regulatory','insurance','certification','equipment','operational','licensing','reporting')),
  name                  text NOT NULL,
  description           text,
  regulatory_body       text,
  regulation_reference  text,
  is_mandatory          boolean NOT NULL DEFAULT true,
  renewal_period_days   integer,
  penalty_description   text,
  is_active             boolean NOT NULL DEFAULT true,
  created_at            timestamptz NOT NULL DEFAULT now(),
  updated_at            timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE mode_requirements ENABLE ROW LEVEL SECURITY;
CREATE POLICY "admin_all_mr"   ON mode_requirements FOR ALL TO authenticated USING (EXISTS (SELECT 1 FROM profiles WHERE id=auth.uid() AND role IN ('admin','consultant')));
CREATE POLICY "client_read_mr" ON mode_requirements FOR SELECT TO authenticated USING (is_active = true);
CREATE INDEX IF NOT EXISTS idx_mode_req_mode ON mode_requirements (transportation_mode_id, requirement_type);

-- ── Compliance Checklists ──────────────────────────────
CREATE TABLE IF NOT EXISTS compliance_checklists (
  id                    uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name                  text NOT NULL,
  description           text,
  checklist_type        text NOT NULL DEFAULT 'regulatory'
                        CHECK (checklist_type IN ('regulatory','safety','operational','financial','environmental','hr')),
  transportation_mode_id uuid REFERENCES transportation_modes(id),
  applies_to_all_modes  boolean NOT NULL DEFAULT true,
  items                 jsonb NOT NULL DEFAULT '[]',
  version               text DEFAULT '1.0',
  effective_date        date,
  is_active             boolean NOT NULL DEFAULT true,
  created_at            timestamptz NOT NULL DEFAULT now(),
  updated_at            timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE compliance_checklists ENABLE ROW LEVEL SECURITY;
CREATE POLICY "admin_all_cc"   ON compliance_checklists FOR ALL TO authenticated USING (EXISTS (SELECT 1 FROM profiles WHERE id=auth.uid() AND role IN ('admin','consultant')));
CREATE POLICY "client_read_cc" ON compliance_checklists FOR SELECT TO authenticated USING (is_active = true);

-- ── Dashboard Widgets ──────────────────────────────────
CREATE TABLE IF NOT EXISTS dashboard_widgets (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name             text NOT NULL,
  widget_type      text NOT NULL
                   CHECK (widget_type IN ('stat_card','line_chart','bar_chart','radar_chart','pie_chart','table','list','gauge','score_ring','map','comparison','heatmap')),
  data_source      text NOT NULL,
  query_config     jsonb,
  display_config   jsonb,
  default_size     text DEFAULT 'medium' CHECK (default_size IN ('small','medium','large','full')),
  refresh_seconds  integer DEFAULT 300,
  roles            text[] DEFAULT '{client,consultant,admin}',
  is_active        boolean NOT NULL DEFAULT true,
  created_at       timestamptz NOT NULL DEFAULT now(),
  updated_at       timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE dashboard_widgets ENABLE ROW LEVEL SECURITY;
CREATE POLICY "admin_all_dw"   ON dashboard_widgets FOR ALL TO authenticated USING (EXISTS (SELECT 1 FROM profiles WHERE id=auth.uid() AND role IN ('admin','consultant')));
CREATE POLICY "client_read_dw" ON dashboard_widgets FOR SELECT TO authenticated USING (is_active = true);

-- ── Dashboard Layouts ──────────────────────────────────
CREATE TABLE IF NOT EXISTS dashboard_layouts (
  id                    uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name                  text NOT NULL,
  role                  text NOT NULL DEFAULT 'client'
                        CHECK (role IN ('client','consultant','admin')),
  transportation_mode_id uuid REFERENCES transportation_modes(id),
  layout                jsonb NOT NULL DEFAULT '[]',
  is_default            boolean NOT NULL DEFAULT false,
  is_active             boolean NOT NULL DEFAULT true,
  created_at            timestamptz NOT NULL DEFAULT now(),
  updated_at            timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE dashboard_layouts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "admin_all_dl"   ON dashboard_layouts FOR ALL TO authenticated USING (EXISTS (SELECT 1 FROM profiles WHERE id=auth.uid() AND role IN ('admin','consultant')));
CREATE POLICY "client_read_dl" ON dashboard_layouts FOR SELECT TO authenticated USING (is_active = true);

-- ── Notification Templates ─────────────────────────────
CREATE TABLE IF NOT EXISTS notification_templates (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name             text NOT NULL,
  slug             text UNIQUE NOT NULL,
  event_type       text NOT NULL,
  channels         text[] DEFAULT '{in_app}',
  subject_template text,
  body_template    text NOT NULL,
  variables        jsonb,
  roles            text[] DEFAULT '{client}',
  is_active        boolean NOT NULL DEFAULT true,
  created_at       timestamptz NOT NULL DEFAULT now(),
  updated_at       timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE notification_templates ENABLE ROW LEVEL SECURITY;
CREATE POLICY "admin_all_nt"   ON notification_templates FOR ALL TO authenticated USING (EXISTS (SELECT 1 FROM profiles WHERE id=auth.uid() AND role IN ('admin','consultant')));
CREATE POLICY "client_read_nt" ON notification_templates FOR SELECT TO authenticated USING (is_active = true);

-- ── System Settings ────────────────────────────────────
CREATE TABLE IF NOT EXISTS system_settings (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  key         text UNIQUE NOT NULL,
  value       jsonb NOT NULL,
  description text,
  category    text NOT NULL DEFAULT 'general',
  is_public   boolean NOT NULL DEFAULT false,
  updated_by  uuid REFERENCES profiles(id),
  updated_at  timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE system_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "admin_all_ss"   ON system_settings FOR ALL TO authenticated USING (EXISTS (SELECT 1 FROM profiles WHERE id=auth.uid() AND role = 'admin'));
CREATE POLICY "read_public_ss" ON system_settings FOR SELECT TO authenticated USING (is_public = true);

-- ── Feature Flags ──────────────────────────────────────
CREATE TABLE IF NOT EXISTS feature_flags (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  key         text UNIQUE NOT NULL,
  is_enabled  boolean NOT NULL DEFAULT false,
  description text,
  roles       text[],
  conditions  jsonb,
  updated_by  uuid REFERENCES profiles(id),
  updated_at  timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE feature_flags ENABLE ROW LEVEL SECURITY;
CREATE POLICY "admin_all_ff"   ON feature_flags FOR ALL TO authenticated USING (EXISTS (SELECT 1 FROM profiles WHERE id=auth.uid() AND role = 'admin'));
CREATE POLICY "auth_read_ff"   ON feature_flags FOR SELECT TO authenticated USING (true);

-- ── Module Settings ────────────────────────────────────
CREATE TABLE IF NOT EXISTS module_settings (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  module      text NOT NULL,
  key         text NOT NULL,
  value       jsonb NOT NULL,
  description text,
  updated_by  uuid REFERENCES profiles(id),
  updated_at  timestamptz NOT NULL DEFAULT now(),
  UNIQUE(module, key)
);
ALTER TABLE module_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "admin_all_ms"   ON module_settings FOR ALL TO authenticated USING (EXISTS (SELECT 1 FROM profiles WHERE id=auth.uid() AND role IN ('admin','consultant')));
CREATE POLICY "auth_read_ms"   ON module_settings FOR SELECT TO authenticated USING (true);

-- ── Environment Settings ───────────────────────────────
CREATE TABLE IF NOT EXISTS environment_settings (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  environment text NOT NULL DEFAULT 'production'
              CHECK (environment IN ('production','staging','development')),
  key         text NOT NULL,
  value       jsonb NOT NULL,
  description text,
  is_secret   boolean NOT NULL DEFAULT false,
  updated_by  uuid REFERENCES profiles(id),
  updated_at  timestamptz NOT NULL DEFAULT now(),
  UNIQUE(environment, key)
);
ALTER TABLE environment_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "admin_all_es" ON environment_settings FOR ALL TO authenticated USING (EXISTS (SELECT 1 FROM profiles WHERE id=auth.uid() AND role = 'admin'));

-- ── Prompt Library (canonical view over ai_prompt_library) ─
CREATE OR REPLACE VIEW prompt_library AS SELECT * FROM ai_prompt_library;

-- ── updated_at triggers for new tables ────────────────
CREATE OR REPLACE FUNCTION set_updated_at_v2()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END;
$$;

DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'question_bank','questionnaire_sections','document_requirements',
    'formula_library','risk_rules','recommendation_library',
    'mode_requirements','compliance_checklists','dashboard_widgets',
    'dashboard_layouts','notification_templates'
  ] LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS trg_set_updated_%I ON %I', t, t);
    EXECUTE format('CREATE TRIGGER trg_set_updated_%I BEFORE UPDATE ON %I FOR EACH ROW EXECUTE FUNCTION set_updated_at_v2()', t, t);
  END LOOP;
END $$;
