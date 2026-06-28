-- Sprint 8: Materialized view for dashboard org score summary
-- Aggregates per-org assessment stats so the consultant dashboard
-- can render quickly without a full table scan on assessments.

CREATE MATERIALIZED VIEW IF NOT EXISTS mv_org_score_summary AS
SELECT
  a.organization_id,
  o.name                                    AS org_name,
  o.subscription_tier,
  o.subscription_status,
  COUNT(a.id)                               AS total_assessments,
  COUNT(a.id) FILTER (WHERE a.status = 'completed')  AS completed_assessments,
  COUNT(a.id) FILTER (WHERE a.status = 'in_progress') AS in_progress_assessments,
  ROUND(AVG(a.overall_score) FILTER (WHERE a.overall_score IS NOT NULL), 1) AS avg_score,
  MAX(a.overall_score)                      AS max_score,
  MIN(a.overall_score) FILTER (WHERE a.overall_score IS NOT NULL) AS min_score,
  MAX(a.created_at)                         AS latest_assessment_at
FROM assessments a
JOIN organizations o ON o.id = a.organization_id
GROUP BY a.organization_id, o.name, o.subscription_tier, o.subscription_status
WITH DATA;

-- Unique index required for REFRESH CONCURRENTLY
CREATE UNIQUE INDEX IF NOT EXISTS idx_mv_org_score_summary_org_id
  ON mv_org_score_summary(organization_id);

-- Fast lookup by subscription tier (admin billing dashboards)
CREATE INDEX IF NOT EXISTS idx_mv_org_score_summary_tier
  ON mv_org_score_summary(subscription_tier, avg_score DESC NULLS LAST);

-- Refresh function — call this from a scheduled job or after assessments are updated
CREATE OR REPLACE FUNCTION refresh_org_score_summary()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  REFRESH MATERIALIZED VIEW CONCURRENTLY mv_org_score_summary;
END;
$$;

-- Grant read access to authenticated users (RLS is not applied to materialized views;
-- the view only exposes aggregated, non-PII data)
GRANT SELECT ON mv_org_score_summary TO authenticated;
