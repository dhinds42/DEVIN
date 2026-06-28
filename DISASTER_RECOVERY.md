# Disaster Recovery

This document defines the recovery procedures, objectives, and contacts for the TBHI platform.

---

## Recovery Objectives

| Metric | Target | Notes |
|--------|--------|-------|
| RTO (Recovery Time Objective) | < 4 hours | Time to restore full service after incident |
| RPO (Recovery Point Objective) | < 24 hours | Maximum acceptable data loss |
| MTTR (Mean Time to Restore) | < 2 hours | Target for common incidents |

---

## Incident Severity Levels

| Level | Description | Examples | Response Time |
|-------|-------------|---------|---------------|
| P1 — Critical | Full service outage; data loss risk | Database unreachable, auth down | Immediate |
| P2 — High | Major feature broken; significant user impact | Payments failing, reports not generating | < 1 hour |
| P3 — Medium | Partial degradation; workaround exists | Slow queries, single page broken | < 4 hours |
| P4 — Low | Minor issue; cosmetic or edge case | UI misalignment, non-critical warning | < 24 hours |

---

## Runbooks by Incident Type

### P1: Supabase Database Unreachable

**Symptoms:** All API calls return 503/connection errors; app shows loading spinners indefinitely.

**Steps:**
1. Check Supabase status page: https://status.supabase.com
2. If Supabase incident confirmed — wait for resolution; no action needed.
3. If no Supabase incident — check project-specific status in Supabase dashboard → **Project Health**.
4. Check if connection limit was hit: **Database → Connection Pooling → Connections**.
5. If connection limit exceeded, temporarily pause non-critical Edge Functions to free connections.
6. If database is paused (free tier auto-pause), click **Resume** in Supabase dashboard.
7. Verify recovery: run `SELECT 1` in Supabase SQL editor.

**Post-incident:** Document in `INCIDENT_LOG.md` with timestamp, cause, and duration.

---

### P1: Authentication Service Failure

**Symptoms:** Users cannot sign in; existing sessions show as unauthenticated.

**Steps:**
1. Check Supabase Auth service status.
2. Test auth endpoint: `GET https://<project>.supabase.co/auth/v1/health`.
3. If service is up but users can't sign in — check `profiles` table RLS policies; a misconfigured policy can block all auth.
4. Verify `auth.users` table is reachable: check in SQL editor `SELECT COUNT(*) FROM auth.users`.
5. Check for recent migrations that modified `profiles` or RLS policies.
6. Roll back the offending migration if safe (see Migration Rollback below).

---

### P2: Stripe Webhook Processing Failure

**Symptoms:** Payments succeed on Stripe dashboard but organization status doesn't update; billing stuck.

**Steps:**
1. Check Supabase Edge Function logs: **Edge Functions → stripe-webhook → Logs**.
2. Check Stripe webhook delivery: **Stripe Dashboard → Developers → Webhooks → select endpoint → Recent deliveries**.
3. Common causes:
   - `STRIPE_WEBHOOK_SECRET` mismatch — verify secret matches the live endpoint signing secret.
   - Edge Function timed out — check for slow database queries in `stripe_webhook_events`.
4. Manually replay failed webhook events from Stripe dashboard.
5. For stuck `processing` status: update directly via SQL:
   ```sql
   UPDATE organizations SET subscription_status = 'active'
   WHERE stripe_customer_id = '<customer_id>';
   ```
6. Check `stripe_webhook_events` for duplicate processing:
   ```sql
   SELECT stripe_event_id, status, created_at FROM stripe_webhook_events
   WHERE status = 'processing' AND created_at < now() - interval '1 hour';
   ```

---

### P2: Edge Function Deployment Failure

**Symptoms:** Edge Function returns 500; Supabase function logs show import/syntax errors.

**Steps:**
1. Read function logs in Supabase dashboard → Edge Functions → [function name] → Logs.
2. If a bad deployment caused the failure — redeploy the last known good version.
3. Use the Supabase MCP `deploy_edge_function` tool with the corrected source.
4. Verify recovery with a test invocation.

---

### P3: Data Migration Failure Mid-Run

**Symptoms:** Migration applied partially; schema in inconsistent state; subsequent migrations fail.

**Steps:**
1. Identify which statement failed: check Supabase dashboard → **Database → Migrations**.
2. Do NOT re-run the migration as-is — it will likely fail again or create duplicates.
3. Manually reverse completed statements (see Migration Rollback below).
4. Fix the migration SQL.
5. Re-apply via `apply_migration` MCP tool.

---

### P3: Frontend Deployment Failure

**Symptoms:** Hosting platform reports build failure; production app serving stale version.

**Steps:**
1. Check build logs in hosting platform dashboard.
2. Common causes:
   - Missing `VITE_SUPABASE_URL` or `VITE_SUPABASE_ANON_KEY` — set in platform environment variables.
   - TypeScript errors introduced by a recent commit — run `npm run typecheck` locally.
   - Dependency install failure — check for `package-lock.json` conflicts.
3. Fix the root cause on a branch, verify CI passes, then re-merge.
4. Force a redeploy if the fix is only config (env var change) — no code change needed.

---

## Migration Rollback Strategy

Supabase does not auto-rollback failed migrations. Manual rollback steps:

### For `ADD COLUMN` migrations:
```sql
ALTER TABLE <table> DROP COLUMN IF EXISTS <column>;
```

### For `CREATE TABLE` migrations:
```sql
DROP TABLE IF EXISTS <table>;
```

### For `CREATE INDEX` migrations:
```sql
DROP INDEX IF EXISTS <index_name>;
```

### For constraint changes (`DROP CONSTRAINT ... ADD CONSTRAINT`):
```sql
-- Re-add the original constraint
ALTER TABLE <table> ADD CONSTRAINT <name> CHECK (<original_expression>);
```

### For seed data (`INSERT ... ON CONFLICT DO NOTHING`):
Seed migrations are generally safe to re-run. If a re-run causes duplicate key errors, truncate and re-seed:
```sql
TRUNCATE TABLE <table> RESTART IDENTITY CASCADE;
-- Then re-run the seed INSERT statements
```

**Note:** Never roll back migrations that affect live user data (assessments, organizations, profiles) without a full data backup in hand.

---

## Key Contacts and Resources

| Resource | URL / Location |
|----------|---------------|
| Supabase status | https://status.supabase.com |
| Supabase dashboard | https://app.supabase.com |
| Stripe dashboard | https://dashboard.stripe.com |
| Sentry errors | https://sentry.io (if DSN configured) |
| GitHub Actions | `.github/workflows/ci.yml` |
| Deployment runbook | `DEPLOYMENT_RUNBOOK.md` |
| Backup strategy | `BACKUP_STRATEGY.md` |

---

## Post-Incident Review

After every P1 or P2 incident, complete a post-mortem within 48 hours:

1. **Timeline** — when was the issue first detected, when was it resolved?
2. **Root cause** — what caused the incident?
3. **Impact** — how many users were affected? What data was at risk?
4. **Detection** — how was it found (monitoring alert, user report, etc.)?
5. **Resolution** — what fixed it?
6. **Prevention** — what process, monitoring, or code change prevents recurrence?

Store post-mortems in `docs/post-mortems/YYYY-MM-DD-title.md`.
