# CI/CD Pipeline

This document describes the continuous integration and deployment pipeline for the TBHI platform.

---

## Pipeline Overview

The pipeline is defined in `.github/workflows/ci.yml` and runs on every push and pull request targeting `main` or `develop`.

### Steps (in order, fail-fast)

| Step | Command | Failure behavior |
|------|---------|-----------------|
| Install | `npm ci` | Abort all remaining steps |
| Typecheck | `npm run typecheck` | Abort |
| Lint | `npm run lint` | Abort |
| Build | `npm run build` | Abort |
| Test | `npm test` | Abort |
| Coverage | `npm run test:coverage` | Non-blocking (informational) |

A pull request cannot be merged if any blocking step fails.

---

## Branch Strategy

| Branch | Purpose | Auto-deploys |
|--------|---------|--------------|
| `main` | Production — always deployable | Yes (production) |
| `develop` | Integration — feature branches merge here | Yes (staging, if configured) |
| `feature/*` | Individual features | No |
| `fix/*` | Bug fixes | No |
| `hotfix/*` | Critical production fixes | No — manual deploy after merge to `main` |

### Rules

- Direct pushes to `main` are blocked; all changes arrive via PR from `develop` or `hotfix/*`.
- Every PR requires passing CI before merge.
- `develop` → `main` merges are squash-merged with a release commit message.

---

## Environment Variables in CI

The build step requires `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` to be set (the startup guard in `src/main.tsx` throws if either is absent). In CI, placeholder values are used since the build is a compile-time step, not a runtime test:

```yaml
env:
  VITE_SUPABASE_URL: ${{ secrets.VITE_SUPABASE_URL || 'https://placeholder.supabase.co' }}
  VITE_SUPABASE_ANON_KEY: ${{ secrets.VITE_SUPABASE_ANON_KEY || 'placeholder-anon-key' }}
```

For forks, the `||` fallback ensures the pipeline still runs without secrets configured.

---

## Deployment

### Production (Bolt / Netlify / Vercel)

1. Merge `develop` → `main` via PR.
2. CI passes on `main`.
3. Hosting platform detects push to `main` and triggers build:
   ```
   npm ci && npm run build
   ```
4. Publish `dist/` directory.
5. Set environment variables in hosting platform dashboard:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`

### Supabase Edge Functions

Edge Functions are deployed separately via the Supabase MCP tool or CLI:

```bash
# Deploy a single function
supabase functions deploy <function-slug>

# Deploy all functions
supabase functions deploy
```

Edge Function secrets (`STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `OPENAI_API_KEY`, `DENO_ENV`) are managed in the Supabase dashboard under **Project Settings → Edge Functions → Secrets**.

### Database Migrations

Migrations are applied in ascending timestamp order. Never reorder or modify a migration that has already run in production.

```bash
# Apply pending migrations (Supabase CLI)
supabase db push
```

Or apply migrations individually via the Supabase MCP `apply_migration` tool during development.

---

## Release Checklist

Before merging `develop` → `main`:

- [ ] All CI checks pass on `develop`
- [ ] `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` set in hosting platform
- [ ] `STRIPE_SECRET_KEY` is `sk_live_...` (not `sk_test_...`)
- [ ] `STRIPE_WEBHOOK_SECRET` updated to match live webhook endpoint
- [ ] `DENO_ENV=production` set in Supabase secrets
- [ ] Pending migrations reviewed for destructive operations
- [ ] `npm audit` run — no unfixed critical/high direct vulnerabilities

---

## Dependency Security

### Current Vulnerability Status (as of 2026-06-25)

| Severity | Count | Direct packages |
|----------|-------|-----------------|
| High | 9 | `vite` (fixable), `xlsx` (no upstream fix) |
| Moderate | 6 | Transitive only (Babel/ESLint toolchain) |
| Low | 2 | Transitive only |

### Actions

**`vite` (HIGH — direct):** Update to `^5.4.21` or later via `npm update vite`. The vulnerability is in Vite's dev server; the production build artifact is not affected.

**`xlsx` (HIGH — direct, no fix):** The `xlsx` package (SheetJS Community Edition) has a known ReDoS vulnerability with no upstream patch in the free tier. Options:
1. Evaluate replacing with `exceljs` or `papaparse` (for CSV-only flows).
2. Restrict `xlsx` usage to server-side Edge Functions only (not callable from untrusted input in the browser).
3. Accept risk if `xlsx` is only used with internally-generated data.

**Transitive vulnerabilities (Babel, ESLint toolchain):** These affect only build/dev tooling, not the production bundle. Update via `npm update` to pull in patched transitive versions.

### Keeping Dependencies Updated

Run `npm outdated` monthly and update packages in this order:
1. Security patches first (any severity)
2. Minor versions of direct runtime deps (`react`, `@supabase/supabase-js`, `recharts`)
3. Dev tooling updates (`vite`, `typescript`, `eslint`) — test locally before merging
4. Major version upgrades — planned, tested in a feature branch

---

## Monitoring Integration

Error monitoring is integrated via `@sentry/react`:

- Sentry is initialized in `src/main.tsx` when `VITE_SENTRY_DSN` is set.
- The `AppErrorBoundary` in `src/App.tsx` calls `Sentry.captureException` on React render errors.
- If `VITE_SENTRY_DSN` is not set, Sentry is silently disabled — no errors are thrown.

To enable Sentry:
1. Create a project at sentry.io.
2. Copy the DSN.
3. Set `VITE_SENTRY_DSN=https://...@sentry.io/...` in your hosting platform environment variables.
