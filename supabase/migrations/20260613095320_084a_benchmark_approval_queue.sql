
-- MODULE 8: BENCHMARK APPROVAL QUEUE
-- Extends import staging with full admin approval workflow
-- Promotes approved records to: benchmark_metrics, benchmark_history, indicator_dictionary, normalized_indicator_values

-- ─── Additional columns for MODULE 8 edits and promotion tracking ─────────────
ALTER TABLE benchmark_import_staging
  ADD COLUMN IF NOT EXISTS definition_edited      text,
  ADD COLUMN IF NOT EXISTS value_edited           text,
  ADD COLUMN IF NOT EXISTS value_numeric_edited   numeric,
  ADD COLUMN IF NOT EXISTS category_assigned      text,
  ADD COLUMN IF NOT EXISTS mode_assigned          text,
  ADD COLUMN IF NOT EXISTS notes                  text,
  ADD COLUMN IF NOT EXISTS promoted_indicator_id  uuid REFERENCES indicator_dictionary(id),
  ADD COLUMN IF NOT EXISTS promoted_norm_value_id uuid;

-- ─── benchmark_approval_log ───────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS benchmark_approval_log (
  id              uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  staging_id      uuid        REFERENCES benchmark_import_staging(id) ON DELETE CASCADE,
  action          text        NOT NULL
                    CHECK (action IN ('approved','rejected','sent_back','edited','assigned')),
  previous_status text,
  new_status      text,
  changed_fields  jsonb,
  performed_by    text        NOT NULL DEFAULT 'admin',
  reason          text,
  promoted_to     jsonb,
  performed_at    timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE benchmark_approval_log ENABLE ROW LEVEL SECURITY;
CREATE POLICY "select_approval_log" ON benchmark_approval_log FOR SELECT TO authenticated USING (true);
CREATE POLICY "insert_approval_log" ON benchmark_approval_log FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "update_approval_log" ON benchmark_approval_log FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "delete_approval_log" ON benchmark_approval_log FOR DELETE TO authenticated USING (true);

CREATE INDEX IF NOT EXISTS idx_approval_log_staging_id ON benchmark_approval_log(staging_id);
CREATE INDEX IF NOT EXISTS idx_approval_log_action      ON benchmark_approval_log(action);

-- ─── APPROVAL QUEUE VIEW ──────────────────────────────────────────────────────
CREATE OR REPLACE VIEW benchmark_approval_queue_view AS
SELECT
  s.id                                                          AS staging_id,
  s.upload_id                                                   AS file_id,
  s.source_id,
  bs.name                                                       AS source_display_name,
  COALESCE(s.source_name, bs.name, '—')                        AS source_name,
  s.report_name,
  s.report_year,
  s.metric_name,
  COALESCE(s.definition_edited, s.metric_description)          AS metric_definition,
  COALESCE(s.value_edited, s.extracted_value)                  AS benchmark_value,
  COALESCE(s.value_numeric_edited, s.value_numeric)            AS value_numeric,
  s.unit,
  COALESCE(s.mode_assigned, s.transportation_mode)             AS transportation_mode,
  s.industry_segment,
  s.geography,
  s.reporting_period,
  s.page_number,
  s.table_number                                               AS table_reference,
  s.confidence_score,
  s.data_quality_score,
  s.extraction_method,
  s.quality_issues,
  s.staging_status,
  s.review_status,
  s.rejection_reason,
  s.send_back_reason,
  s.review_notes,
  s.notes,
  -- assignment fields
  s.category_id,
  COALESCE(bc.category_name, bc.name)                          AS category_name,
  bc.color_hex                                                 AS category_color,
  s.indicator_id,
  id_dict.indicator_name,
  id_dict.indicator_code,
  s.peer_group_id,
  pg.peer_group_name,
  -- promotion results
  s.promoted_metric_id,
  s.promoted_history_id,
  s.promoted_indicator_id,
  s.promoted_norm_value_id,
  s.promoted_at,
  s.approved_by,
  s.approved_at,
  s.reviewed_by,
  s.reviewed_at,
  -- edit tracking
  s.definition_edited,
  s.value_edited,
  s.value_numeric_edited,
  s.category_assigned,
  s.mode_assigned,
  -- timestamps
  s.created_at,
  s.updated_at
FROM benchmark_import_staging s
LEFT JOIN benchmark_sources    bs      ON bs.id             = s.source_id
LEFT JOIN benchmark_categories bc      ON bc.id             = s.category_id
LEFT JOIN indicator_dictionary  id_dict ON id_dict.id       = s.indicator_id
LEFT JOIN peer_groups           pg      ON pg.peer_group_id = s.peer_group_id;

GRANT SELECT ON benchmark_approval_queue_view TO authenticated;

-- ─── STATS FUNCTION ───────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION get_approval_queue_stats()
RETURNS TABLE(
  total          bigint,
  pending        bigint,
  needs_review   bigint,
  approved       bigint,
  rejected       bigint,
  sent_back      bigint,
  imported       bigint,
  avg_confidence numeric
)
LANGUAGE sql SECURITY DEFINER AS $$
SELECT
  COUNT(*)                                                          AS total,
  COUNT(*) FILTER (WHERE staging_status = 'pending')               AS pending,
  COUNT(*) FILTER (WHERE review_status  = 'needs_review')          AS needs_review,
  COUNT(*) FILTER (WHERE review_status  = 'approved')              AS approved,
  COUNT(*) FILTER (WHERE staging_status = 'rejected')              AS rejected,
  COUNT(*) FILTER (WHERE staging_status = 'sent_back')             AS sent_back,
  COUNT(*) FILTER (WHERE staging_status = 'imported')              AS imported,
  ROUND(AVG(confidence_score * 100), 1)                            AS avg_confidence
FROM benchmark_import_staging;
$$;

-- ─── FULL PROMOTION FUNCTION ──────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION promote_staging_record(
  p_staging_id    uuid,
  p_category_id   uuid    DEFAULT NULL,
  p_indicator_id  uuid    DEFAULT NULL,
  p_peer_group_id uuid    DEFAULT NULL,
  p_approved_by   text    DEFAULT 'admin'
)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
  v_rec                 benchmark_import_staging%ROWTYPE;
  v_metric_id           uuid;
  v_history_id          uuid;
  v_indicator_id        uuid;
  v_norm_value_id       uuid;
  v_final_value_num     numeric;
  v_final_name          text;
  v_final_desc          text;
  v_final_unit          text;
  v_final_mode          text;
  v_final_category_id   uuid;
  v_final_indicator_id  uuid;
  v_final_peer_group_id uuid;
  v_metric_key          text;
  v_report_year         integer;
  v_now                 timestamptz := now();
BEGIN
  SELECT * INTO v_rec FROM benchmark_import_staging WHERE id = p_staging_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'Staging record % not found', p_staging_id; END IF;

  v_final_name          := COALESCE(v_rec.metric_name, 'Unknown Metric');
  v_final_desc          := COALESCE(v_rec.definition_edited, v_rec.metric_description);
  v_final_unit          := COALESCE(v_rec.unit, '—');
  v_final_mode          := COALESCE(v_rec.mode_assigned, v_rec.transportation_mode);
  v_final_value_num     := COALESCE(v_rec.value_numeric_edited, v_rec.value_numeric);
  v_final_category_id   := COALESCE(p_category_id, v_rec.category_id);
  v_final_indicator_id  := COALESCE(p_indicator_id, v_rec.indicator_id);
  v_final_peer_group_id := COALESCE(p_peer_group_id, v_rec.peer_group_id);
  v_report_year         := COALESCE(v_rec.report_year, EXTRACT(YEAR FROM now())::integer);

  -- 1. benchmark_metrics
  v_metric_key := lower(regexp_replace(v_final_name, '[^a-z0-9]+', '_', 'g'))
                  || '_' || EXTRACT(EPOCH FROM now())::bigint;
  INSERT INTO benchmark_metrics (
    metric_name, metric_key, metric_description, unit,
    transportation_mode, industry_segment,
    benchmark_value, reporting_year,
    source_id, category_id,
    confidence_score, source_reference,
    is_published, published_at, status, data_type
  ) VALUES (
    v_final_name, v_metric_key, v_final_desc, v_final_unit,
    v_final_mode, v_rec.industry_segment,
    v_final_value_num, v_report_year,
    v_rec.source_id, v_final_category_id,
    ROUND(COALESCE(v_rec.confidence_score, 0.5) * 100, 2),
    v_rec.report_name,
    true, v_now, 'active', 'numeric'
  )
  RETURNING id INTO v_metric_id;

  -- 2. benchmark_history
  INSERT INTO benchmark_history (
    metric_id, source_id, period_year,
    percentile_50, mean_value,
    confidence_score, status,
    notes, version_number, is_current,
    approved_by, approved_at
  ) VALUES (
    v_metric_id, v_rec.source_id, v_report_year,
    v_final_value_num, v_final_value_num,
    ROUND(COALESCE(v_rec.confidence_score, 0.5) * 100, 2),
    'active',
    format('Promoted from benchmark import. Source: %s (%s). Extraction: %s.',
      v_rec.report_name, v_report_year, v_rec.extraction_method),
    1, true, p_approved_by, v_now
  )
  RETURNING id INTO v_history_id;

  -- 3. indicator_dictionary — update existing or create new entry
  IF v_final_indicator_id IS NOT NULL THEN
    UPDATE indicator_dictionary SET updated_at = v_now WHERE id = v_final_indicator_id;
    v_indicator_id := v_final_indicator_id;
  ELSE
    INSERT INTO indicator_dictionary (
      indicator_name, indicator_code,
      definition, unit,
      transportation_mode, benchmark_category,
      status
    ) VALUES (
      v_final_name,
      lower(regexp_replace(v_final_name, '[^a-z0-9]+', '_', 'g'))
        || '_' || EXTRACT(EPOCH FROM now())::bigint,
      v_final_desc,
      v_final_unit,
      v_final_mode,
      (SELECT COALESCE(category_name, name) FROM benchmark_categories WHERE id = v_final_category_id LIMIT 1),
      'active'
    )
    RETURNING id INTO v_indicator_id;
  END IF;

  -- 4. normalized_indicator_values
  IF v_indicator_id IS NOT NULL AND v_final_value_num IS NOT NULL THEN
    INSERT INTO normalized_indicator_values (
      indicator_id,
      entity_id,
      transportation_mode,
      period_end,
      raw_value,
      peer_mean,
      score_0_100,
      percentile_rank,
      peer_group_id,
      normalization_method
    ) VALUES (
      v_indicator_id,
      COALESCE(v_rec.source_id::text, 'benchmark_import'),
      v_final_mode,
      make_date(v_report_year, 12, 31),
      v_final_value_num,
      v_final_value_num,
      LEAST(100, GREATEST(0, ROUND(COALESCE(v_rec.confidence_score, 0.5) * 100, 2))),
      50,
      v_final_peer_group_id,
      'benchmark_import'
    )
    RETURNING normalized_value_id INTO v_norm_value_id;
  END IF;

  -- 5. Mark staging record as imported
  UPDATE benchmark_import_staging SET
    staging_status         = 'imported',
    review_status          = 'approved',
    approved_by            = p_approved_by,
    approved_at            = v_now,
    promoted_metric_id     = v_metric_id,
    promoted_history_id    = v_history_id,
    promoted_indicator_id  = v_indicator_id,
    promoted_norm_value_id = v_norm_value_id,
    promoted_at            = v_now,
    benchmark_history_id   = v_history_id,
    category_id            = v_final_category_id,
    indicator_id           = v_indicator_id,
    peer_group_id          = v_final_peer_group_id,
    updated_at             = v_now
  WHERE id = p_staging_id;

  -- 6. Audit log
  INSERT INTO benchmark_approval_log
    (staging_id, action, previous_status, new_status, performed_by, promoted_to)
  VALUES
    (p_staging_id, 'approved', v_rec.staging_status, 'imported', p_approved_by,
     jsonb_build_object(
       'metric_id',    v_metric_id,
       'history_id',   v_history_id,
       'indicator_id', v_indicator_id,
       'norm_value_id',v_norm_value_id
     ));

  RETURN jsonb_build_object(
    'metric_id',    v_metric_id,
    'history_id',   v_history_id,
    'indicator_id', v_indicator_id,
    'norm_value_id',v_norm_value_id
  );
END;
$$;

-- ─── BATCH PROMOTION FUNCTION ─────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION batch_promote_staging_records(
  p_staging_ids uuid[],
  p_approved_by text DEFAULT 'admin'
)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
  v_id      uuid;
  v_result  jsonb;
  v_results jsonb := '[]'::jsonb;
  v_success integer := 0;
  v_failed  integer := 0;
BEGIN
  FOREACH v_id IN ARRAY p_staging_ids LOOP
    BEGIN
      v_result := promote_staging_record(v_id, NULL, NULL, NULL, p_approved_by);
      v_results := v_results || jsonb_build_array(
        jsonb_build_object('id', v_id, 'success', true, 'result', v_result)
      );
      v_success := v_success + 1;
    EXCEPTION WHEN OTHERS THEN
      v_results := v_results || jsonb_build_array(
        jsonb_build_object('id', v_id, 'success', false, 'error', SQLERRM)
      );
      v_failed := v_failed + 1;
    END;
  END LOOP;
  RETURN jsonb_build_object('promoted', v_success, 'failed', v_failed, 'details', v_results);
END;
$$;
