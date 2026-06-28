# ROLLBACK RUNBOOK

## When to Roll Back

Roll back immediately if any of the following occur within 30 minutes of deployment:
- Frontend returns blank screen or 500 errors for >5% of users
- Login flow broken (auth redirect loop or infinite loading)
- Stripe checkout returns errors
- Database RLS violations appearing in logs at high volume
- Edge function error rate >5%

---

## Frontend Rollback

### Hosting platform (e.g., Netlify, Vercel)
1. Go to deployments list
2. Find the last known-good deployment
3. Click "Publish" / "Promote to production"
4. Verify landing page loads

This takes ~2 minutes and requires no database changes.

---

## Database Migration Rollback

### Safe rollbacks (additive-only migrations)
Migrations that only ADD columns, tables, or indexes can be left in place — they are non-breaking.

### Column removal or type change rollbacks
These are NOT used in this codebase by policy. If needed:
1. Restore from the most recent Supabase backup (daily automatic backups)
2. Or: manually reverse the specific DDL change

### Rollback a specific migration
```sql
-- Example: remove a column added in last migration
ALTER TABLE <table> DROP COLUMN IF EXISTS <column>;

-- Example: revert a CHECK constraint change
ALTER TABLE <table> DROP CONSTRAINT IF EXISTS <constraint_name>;
```

---

## Edge Function Rollback

Edge functions are versioned by Supabase. To redeploy a previous version:
```bash
# Revert the function source to the previous git commit
git checkout <previous-commit-sha> -- supabase/functions/<slug>/index.ts
# Redeploy
supabase functions deploy <slug>
```

---

## RLS Policy Rollback

If a new RLS policy blocks legitimate access:
```sql
-- Temporarily drop the problematic policy
DROP POLICY IF EXISTS "<policy_name>" ON <table>;

-- Re-add the previous policy
CREATE POLICY "<policy_name>" ON <table> FOR <cmd>
  TO authenticated USING (<previous_condition>);
```

---

## Incident Communication Template

```
INCIDENT: [Brief description]
STATUS: Investigating / Mitigating / Resolved
IMPACT: [What users are affected]
STARTED: [UTC timestamp]
ACTION: Rolling back to deployment [ID] from [date/time]
ETA: ~5 minutes
NEXT UPDATE: [UTC timestamp]
```

---

## Backup Schedule

Supabase provides automatic daily point-in-time recovery (PITR) on Pro plan.
- Recovery window: 7 days (Pro) or 30 days (Team/Enterprise)
- To restore: Supabase dashboard → Project Settings → Database → Restore

Verify backup schedule is active before each major deployment.
