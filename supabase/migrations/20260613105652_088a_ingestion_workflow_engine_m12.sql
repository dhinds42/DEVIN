
-- MODULE 12: INGESTION WORKFLOW ENGINE
-- 10-step pipeline for benchmark data ingestion

-- ── Tables ────────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS ingestion_workflows (
  workflow_id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workflow_name       text NOT NULL,
  source_type         text NOT NULL DEFAULT 'manual',
  file_id             uuid REFERENCES benchmark_file_uploads(id) ON DELETE SET NULL,
  source_url          text,
  source_description  text,
  transportation_mode text,
  report_year         integer,
  entity_count        integer DEFAULT 0,
  record_count        integer DEFAULT 0,
  current_step        integer NOT NULL DEFAULT 1,
  total_steps         integer NOT NULL DEFAULT 10,
  status              text NOT NULL DEFAULT 'uploaded'
                        CHECK (status IN ('uploaded','processing','extracted','reviewing','approved','rejected','archived')),
  assigned_to         text,
  submitted_by        text,
  approved_by         text,
  rejection_reason    text,
  metadata            jsonb DEFAULT '{}',
  started_at          timestamptz DEFAULT now(),
  completed_at        timestamptz,
  created_at          timestamptz DEFAULT now(),
  updated_at          timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS ingestion_workflow_steps (
  step_id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workflow_id         uuid NOT NULL REFERENCES ingestion_workflows(workflow_id) ON DELETE CASCADE,
  step_number         integer NOT NULL,
  step_name           text NOT NULL,
  step_key            text NOT NULL,
  status              text NOT NULL DEFAULT 'pending'
                        CHECK (status IN ('pending','running','completed','failed','skipped')),
  started_at          timestamptz,
  completed_at        timestamptz,
  duration_ms         integer,
  records_in          integer DEFAULT 0,
  records_out         integer DEFAULT 0,
  error_message       text,
  result_summary      jsonb DEFAULT '{}',
  created_at          timestamptz DEFAULT now(),
  UNIQUE (workflow_id, step_number)
);

CREATE TABLE IF NOT EXISTS ingestion_workflow_events (
  event_id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workflow_id         uuid NOT NULL REFERENCES ingestion_workflows(workflow_id) ON DELETE CASCADE,
  step_number         integer,
  event_type          text NOT NULL,
  event_message       text NOT NULL,
  actor               text DEFAULT 'system',
  metadata            jsonb DEFAULT '{}',
  created_at          timestamptz DEFAULT now()
);

-- ── RLS ───────────────────────────────────────────────────────────────────────

ALTER TABLE ingestion_workflows       ENABLE ROW LEVEL SECURITY;
ALTER TABLE ingestion_workflow_steps  ENABLE ROW LEVEL SECURITY;
ALTER TABLE ingestion_workflow_events ENABLE ROW LEVEL SECURITY;

CREATE POLICY "select_ingestion_workflows"       ON ingestion_workflows       FOR SELECT TO authenticated USING (true);
CREATE POLICY "insert_ingestion_workflows"       ON ingestion_workflows       FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "update_ingestion_workflows"       ON ingestion_workflows       FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "delete_ingestion_workflows"       ON ingestion_workflows       FOR DELETE TO authenticated USING (true);

CREATE POLICY "select_ingestion_workflow_steps"  ON ingestion_workflow_steps  FOR SELECT TO authenticated USING (true);
CREATE POLICY "insert_ingestion_workflow_steps"  ON ingestion_workflow_steps  FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "update_ingestion_workflow_steps"  ON ingestion_workflow_steps  FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "delete_ingestion_workflow_steps"  ON ingestion_workflow_steps  FOR DELETE TO authenticated USING (true);

CREATE POLICY "select_ingestion_workflow_events" ON ingestion_workflow_events FOR SELECT TO authenticated USING (true);
CREATE POLICY "insert_ingestion_workflow_events" ON ingestion_workflow_events FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "update_ingestion_workflow_events" ON ingestion_workflow_events FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "delete_ingestion_workflow_events" ON ingestion_workflow_events FOR DELETE TO authenticated USING (true);

-- ── Step seed helper ──────────────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION seed_workflow_steps(p_workflow_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
  v_steps text[][] := ARRAY[
    ARRAY['1','Upload Source',    'upload_source'],
    ARRAY['2','Store File',       'store_file'],
    ARRAY['3','Detect Type',      'detect_type'],
    ARRAY['4','Extract Data',     'extract_data'],
    ARRAY['5','Quality Review',   'quality_review'],
    ARRAY['6','Approval Queue',   'approval_queue'],
    ARRAY['7','Normalize Data',   'normalize_data'],
    ARRAY['8','Benchmark Database','benchmark_database'],
    ARRAY['9','Scoring Engine',   'scoring_engine'],
    ARRAY['10','Report Engine',   'report_engine']
  ];
  v_step text[];
BEGIN
  FOREACH v_step SLICE 1 IN ARRAY v_steps LOOP
    INSERT INTO ingestion_workflow_steps (workflow_id, step_number, step_name, step_key, status)
    VALUES (p_workflow_id, v_step[1]::int, v_step[2], v_step[3], 'pending');
  END LOOP;
END;
$$;

-- ── Create workflow ───────────────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION create_ingestion_workflow(
  p_workflow_name       text,
  p_source_type         text    DEFAULT 'manual',
  p_file_id             uuid    DEFAULT NULL,
  p_source_url          text    DEFAULT NULL,
  p_source_description  text    DEFAULT NULL,
  p_transportation_mode text    DEFAULT NULL,
  p_report_year         integer DEFAULT NULL,
  p_submitted_by        text    DEFAULT 'admin'
) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
  v_workflow_id uuid;
BEGIN
  INSERT INTO ingestion_workflows (
    workflow_name, source_type, file_id, source_url, source_description,
    transportation_mode, report_year, submitted_by, status
  ) VALUES (
    p_workflow_name, p_source_type, p_file_id, p_source_url, p_source_description,
    p_transportation_mode, p_report_year, p_submitted_by, 'uploaded'
  )
  RETURNING workflow_id INTO v_workflow_id;

  PERFORM seed_workflow_steps(v_workflow_id);

  INSERT INTO ingestion_workflow_events (workflow_id, event_type, event_message, actor)
  VALUES (v_workflow_id, 'created', 'Workflow created: ' || p_workflow_name, p_submitted_by);

  RETURN v_workflow_id;
END;
$$;

-- ── Advance step ──────────────────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION advance_workflow_step(
  p_workflow_id   uuid,
  p_step_number   integer,
  p_records_in    integer DEFAULT 0,
  p_records_out   integer DEFAULT 0,
  p_result_summary jsonb  DEFAULT '{}',
  p_actor         text    DEFAULT 'system'
) RETURNS void LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
  v_next_step integer := p_step_number + 1;
  v_new_status text;
BEGIN
  -- Complete current step
  UPDATE ingestion_workflow_steps
  SET status       = 'completed',
      completed_at = now(),
      duration_ms  = EXTRACT(EPOCH FROM (now() - COALESCE(started_at, now())))::int * 1000,
      records_in   = p_records_in,
      records_out  = p_records_out,
      result_summary = p_result_summary
  WHERE workflow_id = p_workflow_id AND step_number = p_step_number;

  -- Determine workflow status
  IF p_step_number = 5 THEN
    v_new_status := 'reviewing';
  ELSIF p_step_number = 6 THEN
    v_new_status := 'approved';
  ELSIF p_step_number = 10 THEN
    v_new_status := 'archived';
  ELSE
    v_new_status := 'processing';
  END IF;

  -- Start next step if not final
  IF p_step_number < 10 THEN
    UPDATE ingestion_workflow_steps
    SET status     = 'running',
        started_at = now()
    WHERE workflow_id = p_workflow_id AND step_number = v_next_step;

    UPDATE ingestion_workflows
    SET current_step = v_next_step,
        status       = v_new_status,
        updated_at   = now()
    WHERE workflow_id = p_workflow_id;
  ELSE
    UPDATE ingestion_workflows
    SET current_step  = 10,
        status        = 'archived',
        completed_at  = now(),
        updated_at    = now()
    WHERE workflow_id = p_workflow_id;
  END IF;

  INSERT INTO ingestion_workflow_events (workflow_id, step_number, event_type, event_message, actor)
  VALUES (p_workflow_id, p_step_number, 'step_completed', 'Step ' || p_step_number || ' completed', p_actor);
END;
$$;

-- ── Fail step ─────────────────────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION fail_workflow_step(
  p_workflow_id   uuid,
  p_step_number   integer,
  p_error_message text,
  p_actor         text DEFAULT 'system'
) RETURNS void LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
  UPDATE ingestion_workflow_steps
  SET status        = 'failed',
      completed_at  = now(),
      error_message = p_error_message
  WHERE workflow_id = p_workflow_id AND step_number = p_step_number;

  UPDATE ingestion_workflows
  SET status     = 'processing',
      updated_at = now()
  WHERE workflow_id = p_workflow_id;

  INSERT INTO ingestion_workflow_events (workflow_id, step_number, event_type, event_message, actor)
  VALUES (p_workflow_id, p_step_number, 'step_failed', p_error_message, p_actor);
END;
$$;

-- ── Set workflow status ───────────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION set_workflow_status(
  p_workflow_id      uuid,
  p_status           text,
  p_rejection_reason text DEFAULT NULL,
  p_actor            text DEFAULT 'admin'
) RETURNS void LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
  UPDATE ingestion_workflows
  SET status           = p_status,
      rejection_reason = COALESCE(p_rejection_reason, rejection_reason),
      approved_by      = CASE WHEN p_status = 'approved' THEN p_actor ELSE approved_by END,
      completed_at     = CASE WHEN p_status IN ('archived','rejected') THEN now() ELSE completed_at END,
      updated_at       = now()
  WHERE workflow_id = p_workflow_id;

  INSERT INTO ingestion_workflow_events (workflow_id, event_type, event_message, actor)
  VALUES (p_workflow_id, 'status_changed', 'Status changed to: ' || p_status, p_actor);
END;
$$;

-- ── Start step ────────────────────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION start_workflow_step(
  p_workflow_id uuid,
  p_step_number integer,
  p_actor       text DEFAULT 'system'
) RETURNS void LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
  UPDATE ingestion_workflow_steps
  SET status     = 'running',
      started_at = now()
  WHERE workflow_id = p_workflow_id AND step_number = p_step_number;

  UPDATE ingestion_workflows
  SET current_step = p_step_number,
      status       = 'processing',
      updated_at   = now()
  WHERE workflow_id = p_workflow_id;

  INSERT INTO ingestion_workflow_events (workflow_id, step_number, event_type, event_message, actor)
  VALUES (p_workflow_id, p_step_number, 'step_started', 'Step ' || p_step_number || ' started', p_actor);
END;
$$;

-- ── Stats RPC ─────────────────────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION get_ingestion_workflow_stats()
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
  v_result jsonb;
BEGIN
  SELECT jsonb_build_object(
    'total_workflows',     COUNT(*),
    'uploaded',            COUNT(*) FILTER (WHERE status = 'uploaded'),
    'processing',          COUNT(*) FILTER (WHERE status = 'processing'),
    'extracted',           COUNT(*) FILTER (WHERE status = 'extracted'),
    'reviewing',           COUNT(*) FILTER (WHERE status = 'reviewing'),
    'approved',            COUNT(*) FILTER (WHERE status = 'approved'),
    'rejected',            COUNT(*) FILTER (WHERE status = 'rejected'),
    'archived',            COUNT(*) FILTER (WHERE status = 'archived'),
    'total_records',       COALESCE(SUM(record_count), 0),
    'avg_steps_completed', ROUND(AVG(current_step - 1), 1)
  )
  INTO v_result
  FROM ingestion_workflows;

  RETURN v_result;
END;
$$;

-- ── Detail view ───────────────────────────────────────────────────────────────

CREATE OR REPLACE VIEW ingestion_workflow_detail AS
SELECT
  w.workflow_id,
  w.workflow_name,
  w.source_type,
  w.transportation_mode,
  w.report_year,
  w.entity_count,
  w.record_count,
  w.current_step,
  w.status,
  w.submitted_by,
  w.approved_by,
  w.rejection_reason,
  w.started_at,
  w.completed_at,
  w.created_at,
  COUNT(s.step_id)                                                        AS total_steps,
  COUNT(s.step_id) FILTER (WHERE s.status = 'completed')                 AS steps_completed,
  COUNT(s.step_id) FILTER (WHERE s.status = 'failed')                    AS steps_failed,
  ROUND(
    COUNT(s.step_id) FILTER (WHERE s.status = 'completed')::numeric /
    NULLIF(COUNT(s.step_id), 0) * 100, 1
  )                                                                       AS pct_complete
FROM ingestion_workflows w
LEFT JOIN ingestion_workflow_steps s ON s.workflow_id = w.workflow_id
GROUP BY w.workflow_id;
