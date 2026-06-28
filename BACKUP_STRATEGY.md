# Backup Strategy

This document defines the backup approach, retention policy, and restore procedures for the TBHI platform.

---

## Data Inventory

| Data store | Technology | Criticality | Backup method |
|------------|-----------|-------------|---------------|
| Relational database | Supabase (PostgreSQL) | Critical | PITR + daily snapshots |
| File uploads | Supabase Storage (S3-compatible) | High | Storage replication |
| Edge Function secrets | Supabase Secrets vault | High | Re-provision from secure store |
| Application code | GitHub repository | High | Git history |
| CI/CD configuration | `.github/workflows/` | Medium | Git history |
| Environment variables | Hosting platform + Supabase | High | Document in secure vault |

---

## Database Backup

### Supabase Point-in-Time Recovery (PITR)

Supabase Pro and Enterprise plans include continuous WAL (Write-Ahead Log) archiving, enabling point-in-time recovery.

- **Retention:** 7 days (Pro), 30 days (Enterprise)
- **RPO:** Near-zero (continuous archiving)
- **How to restore:** Supabase Dashboard → **Project Settings → Database → Restore**

To verify PITR is enabled:
1. Go to Supabase Dashboard → **Project Settings → Add-Ons**.
2. Confirm "Point in Time Recovery" is listed as active.
3. If on the free tier, upgrade to Pro to enable PITR.

### Daily Logical Backups (Recommended)

Supplement PITR with daily logical backups using `pg_dump`. Schedule as a cron job or Edge Function:

```bash
pg_dump \
  --no-owner \
  --no-acl \
  --format=custom \
  --file="tbhi-$(date +%Y%m%d).dump" \
  "$SUPABASE_DB_URL"
```

Upload to a separate S3 bucket or cloud storage outside Supabase.

**Retention schedule:**
- Daily backups: 14 days
- Weekly backups (Sunday): 8 weeks
- Monthly backups (1st of month): 12 months

### Migration History

All schema changes are stored as SQL migration files in `supabase/migrations/`. This directory in Git serves as a complete, ordered schema history. Any database can be rebuilt from scratch by running all migrations in order.

**Do not** modify or delete migration files after they have been applied to any environment.

---

## File Storage Backup

Supabase Storage stores uploaded documents (PDFs, images, spreadsheets, benchmark files) in S3-compatible object storage.

### Replication

Supabase does not expose direct S3 replication configuration on lower tiers. Options:

1. **Supabase Storage → Download**: Periodically export critical buckets via the Supabase Storage API:
   ```typescript
   const { data } = await supabase.storage.from('documents').list();
   // Download and archive each file
   ```

2. **Pro/Enterprise:** Contact Supabase for storage backup options.

3. **Recommended:** For large benchmark datasets, also maintain a copy in an external S3 bucket (AWS, Cloudflare R2, etc.) as a secondary store.

### Bucket Inventory

| Bucket | Contents | Criticality |
|--------|---------|-------------|
| `documents` | Client-uploaded files (PDFs, images, spreadsheets) | High |
| `benchmark-files` | Benchmark source data files | High |
| `benchmark-imports` | Staging imports (temporary) | Medium |
| `file-ingestion` | Pipeline ingestion files | Medium |
| `report-exports` | Generated PDF reports | Medium |

---

## Secrets and Environment Variables

Secrets are not backed up by Supabase. They must be documented out-of-band.

**Action required:**
1. Store all production secrets in a password manager (1Password, Bitwarden, etc.) or secrets manager (AWS Secrets Manager, HashiCorp Vault).
2. Ensure at least two team members have access to the secrets store.
3. Rotate secrets annually or immediately after a team member departure.

Secrets inventory (values are not stored here — see your secrets manager):

- `VITE_SUPABASE_URL` — Supabase project URL
- `VITE_SUPABASE_ANON_KEY` — Supabase anon key
- `SUPABASE_SERVICE_ROLE_KEY` — Supabase service role key
- `STRIPE_SECRET_KEY` — Stripe live secret key
- `STRIPE_WEBHOOK_SECRET` — Stripe webhook signing secret
- `OPENAI_API_KEY` — OpenAI API key
- `VITE_SENTRY_DSN` — Sentry DSN (optional)

---

## Restore Procedures

### Restore Database to a Point in Time (Supabase PITR)

1. Go to Supabase Dashboard → **Project Settings → Database → Point-in-Time Recovery**.
2. Select the target timestamp (must be within retention window).
3. Click **Restore** — a new database instance is created. The original project is not modified until you promote the restore.
4. Verify data integrity on the restored instance.
5. Promote the restore to become the new primary.

**Warning:** Restoring to a point in time replaces ALL data from that point onward. Ensure you have exported any data added after the target timestamp.

### Restore from `pg_dump` File

```bash
pg_restore \
  --no-owner \
  --no-acl \
  --clean \
  --if-exists \
  -d "$SUPABASE_DB_URL" \
  tbhi-20260101.dump
```

This will drop and recreate all objects in the dump. Run against an empty or test instance first.

### Rebuild Database from Migrations (Full Schema Restore)

If starting from a fresh Supabase project:

1. Set `SUPABASE_DB_URL` to the new project's connection string.
2. Apply all migrations in order using the Supabase MCP `apply_migration` tool or CLI:
   ```bash
   supabase db push --db-url "$SUPABASE_DB_URL"
   ```
3. Re-run seed migrations (they are idempotent via `ON CONFLICT DO NOTHING`).
4. Restore data from the most recent `pg_dump` backup.

### Restore Supabase Storage Files

1. List files needing restore from backup inventory.
2. Upload via Supabase Storage API:
   ```typescript
   await supabase.storage.from('documents').upload(path, fileBuffer, { upsert: true });
   ```
3. Or use `supabase storage cp` CLI command if Supabase CLI is available.

---

## Recovery Testing

Backups are only valuable if they can be restored. Test recovery procedures quarterly:

| Test | Frequency | Procedure |
|------|-----------|-----------|
| Schema rebuild from migrations | Quarterly | Create fresh Supabase project, run all migrations, verify table count matches production |
| PITR test restore | Quarterly | Restore to 24h ago on staging environment, verify data integrity |
| Secrets rotation | Annually | Rotate all production secrets, update in platform, verify app starts |
| Storage restore drill | Semi-annually | Download and re-upload a sample of files, verify signed URLs work |

Document each test with date, result, and any issues found in `docs/backup-tests/YYYY-MM-DD.md`.

---

## Backup Verification Checklist

Run this checklist monthly:

- [ ] Supabase PITR is enabled and shows a recent `Last backup` timestamp
- [ ] Daily logical backup job ran successfully in the past 24 hours
- [ ] Backup files exist in external storage with correct retention dates
- [ ] At least one team member verified they can access the secrets manager
- [ ] `supabase/migrations/` directory in Git is up to date and not modified
