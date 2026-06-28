# TBHI™ Platform

**Trucking Business Health Index** — An AI-powered assessment and benchmarking platform for transportation companies.

## Overview

TBHI™ provides trucking operators and logistics companies with a comprehensive health score across 12 operational dimensions: financial health, operations, fleet management, safety, compliance, workforce, technology, customer performance, growth readiness, profitability intelligence, leadership, and business resilience.

The platform serves two user types:

- **Clients** — trucking companies that complete assessments, view scores, upload documents, and access reports via a dedicated client portal
- **Staff (consultants & admins)** — internal team members who manage assessments, review submissions, run the scoring engine, manage benchmarks, and configure the platform

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18, TypeScript, Vite, Tailwind CSS |
| Backend | Supabase (PostgreSQL + RLS + Auth) |
| Edge Functions | Deno (Supabase Edge Functions) |
| Payments | Stripe Checkout + Webhooks |
| AI Agents | OpenAI API |
| File Storage | Supabase Storage (documents, benchmarks) |
| Charts | Recharts |
| Icons | Lucide React |

---

## Quick Start

### Prerequisites

- Node.js 18+
- A Supabase project with the migrations applied

### Installation

```bash
npm install
```

### Environment Setup

Copy your Supabase credentials to `.env`:

```bash
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
```

See [ENVIRONMENT.md](./ENVIRONMENT.md) for the complete variable reference.

### Development

```bash
npm run dev
```

The dev server starts on `http://localhost:5173`.

### Verification

```bash
npm run typecheck   # TypeScript — must pass
npm run lint        # ESLint — must pass
npm test            # Vitest — 182 tests
npm run build       # Production build — must succeed
```

### Coverage Report

```bash
npm run test:coverage   # Generates coverage/index.html
```

---

## Project Structure

```
src/
  App.tsx                   # Root router with ErrorBoundary + lazy routes
  contexts/
    AuthContext.tsx          # Auth state, session management, profile loading
    ConfigContext.tsx         # Feature flags and platform config
  components/
    auth/                    # AuthGuard, PermissionGate
    layout/                  # AppShell, Sidebar, TopBar, MainLayout
    engines/                 # Reusable engine UI components
    documents/               # Upload, preview, version history
    scoring/                 # Score display components
  hooks/                     # Data-fetching hooks (one hook per domain)
  lib/
    supabase.ts              # Supabase client
    uploadSecurity.ts        # MIME allowlist, size limits, secure path generators
  pages/                     # Page components (lazy-loaded, one per route)
  services/
    scoringEngine.ts         # TBHI scoring formula (pure, fully tested)
    reportExporter.ts        # XLSX report export
  types/                     # TypeScript type definitions
  utils/
    serverLogger.ts          # Structured server-side logging (secrets redacted)
    debug.ts                 # Debug utilities (dev only)

supabase/
  functions/                 # Edge Functions (Deno)
    _shared/auth.ts          # Shared JWT validation + RBAC helpers
    stripe-checkout/         # Stripe payment flow + webhook handler
    agent-runner/            # AI agent execution
    document-extractor/      # Document AI extraction
    report-generator/        # Report generation
    ...
  migrations/                # 100+ ordered SQL migrations
```

---

## User Roles

| Role | Access |
|------|--------|
| `client` | Client portal only (`/portal/*`) |
| `consultant` | Full staff dashboard + benchmark management |
| `admin` | Everything including security, config, user management |

Role is stored on the `profiles` table and enforced by both client-side `AuthGuard` and server-side RLS policies.

---

## Key Features

### Scoring Engine

The TBHI score is calculated by `src/services/scoringEngine.ts` — a pure TypeScript module with 97%+ test coverage. It computes weighted scores across 12 categories and maps the result to one of 6 risk bands: `excellent`, `healthy`, `stable`, `at_risk`, `high_risk`, `critical`.

### File Uploads

All uploads are validated through `src/lib/uploadSecurity.ts`:

- MIME type allowlist (13 safe types; SVG, HTML, executables, ZIP rejected)
- File size limits by category (documents 25 MB, images 10 MB, spreadsheets 15 MB)
- UUID-based storage paths — user-supplied filenames never reach storage
- Orphan cleanup: if DB insert fails after storage upload, the file is deleted

### Payments

Stripe Checkout with full webhook lifecycle handling (`stripe-checkout` Edge Function):

- Webhook signature verification on every event
- Idempotency via `stripe_webhook_events` table (deduplication by `stripe_event_id`)
- Every event writes to `payment_audit_logs` — no card data or PII logged
- `simulate_success` endpoint disabled in production via `DENO_ENV=production`

### Auth & RBAC

- Supabase email/password auth
- JWT validated server-side on every Edge Function request
- Client-side `AuthGuard` blocks unauthorized route access
- 4-second profile timeout guard prevents infinite loading on RLS failure

---

## Security

See [SECURITY_REMEDIATION.md](./SECURITY_REMEDIATION.md) for the full security posture.

Key properties:
- RLS enabled on every table
- Edge Functions validate JWT and org scope before every write
- Webhook signature verified via Stripe SDK
- Service role key never exposed to client code
- No `eval()` or `new Function()` in production code

---

## Documentation

| Document | Purpose |
|----------|---------|
| [ENVIRONMENT.md](./ENVIRONMENT.md) | All environment variables |
| [DEPLOYMENT_RUNBOOK.md](./DEPLOYMENT_RUNBOOK.md) | Pre-deployment checklist |
| [ROLLBACK_RUNBOOK.md](./ROLLBACK_RUNBOOK.md) | Emergency rollback procedures |
| [TESTING_STRATEGY.md](./TESTING_STRATEGY.md) | Test suite overview and coverage |
| [STORAGE_SECURITY.md](./STORAGE_SECURITY.md) | File upload and storage security |
| [PAYMENTS_SECURITY.md](./PAYMENTS_SECURITY.md) | Stripe webhook security |
| [SECURITY_REMEDIATION.md](./SECURITY_REMEDIATION.md) | Full security audit and remediation log |
| [PRODUCTION_READINESS.md](./PRODUCTION_READINESS.md) | Production readiness checklist |

---

## Migrations

Migrations are in `supabase/migrations/` and numbered sequentially. Apply them in order. The migration runner is Supabase's built-in schema migrations system.

```sql
-- Verify migrations applied
SELECT filename FROM supabase_migrations.schema_migrations ORDER BY filename;
```

---

## Testing

```bash
npm test                  # Run all 182 tests
npm run test:watch        # Watch mode
npm run test:coverage     # Coverage report (target: ≥80% on services/lib)
```

Test suites:

| Suite | Tests | What it covers |
|-------|-------|---------------|
| `rbac.test.ts` | 37 | Role hierarchy, module access, isUUID |
| `uploadSecurity.test.ts` | 37 | MIME validation, size limits, path security |
| `scoringEngine.test.ts` | 64 | Full scoring formula, risk bands, DB rows |
| `payments.test.ts` | 28 | Stripe fixtures, idempotency, audit log |
| `hooks.test.ts` | 16 | React hooks loading/error/success states |

---

## License

Proprietary — TBHI™. All rights reserved.
