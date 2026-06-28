# TESTING STRATEGY

## Status: Implemented — Sprint 5

---

## Stack

| Tool | Purpose |
|------|---------|
| **Vitest 4** | Fast, Vite-native test runner |
| **@testing-library/react** | React hook and component tests |
| **@testing-library/jest-dom** | Extended matchers (toBeInTheDocument, etc.) |
| **@vitest/coverage-v8** | V8-based code coverage |
| **jsdom** | Browser-like DOM environment |

---

## Running Tests

```bash
# Run all tests once
npm test

# Run in watch mode (re-runs on file change)
npm run test:watch

# Run with coverage report
npm run test:coverage
```

Coverage report is written to `coverage/` in text, JSON, and HTML formats.

---

## Test File Layout

```
src/test/
  setup.ts                  # Global setup: jest-dom, env stubs, crypto polyfill
  fixtures/
    index.ts                # All shared test data (users, orgs, form data, events)
  mocks/
    supabase.ts             # Chainable mock Supabase client factory
  rbac.test.ts              # Role hierarchy, module access, isUUID — pure logic
  uploadSecurity.test.ts    # validateUpload, MIME types, size limits, path generators
  scoringEngine.test.ts     # calculateTBHIScore, getRiskBand, benchmarks, DB rows
  payments.test.ts          # Stripe event fixtures, idempotency logic, audit log shape
  hooks.test.ts             # usePaymentProducts, usePaymentIntent, useOrganization
```

---

## Coverage Targets

| Layer | Target | Rationale |
|-------|--------|-----------|
| `src/services/` | ≥ 80% | Core scoring engine — security-critical |
| `src/lib/uploadSecurity.ts` | ≥ 95% | Security utility — every branch tested |
| `src/hooks/usePayments*` | ≥ 60% | Payment state management |
| `src/hooks/useOrganization*` | ≥ 60% | Org data access |

---

## Test Suites

### 1. RBAC Logic (`rbac.test.ts`)
Tests the role hierarchy and module-access rules extracted from `src/hooks/useRBAC.ts` and `supabase/functions/_shared/auth.ts` as pure functions (no React mount needed).

- **Role hierarchy**: `admin > consultant > client` — `roleAtLeast()` for all 9 combinations
- **Client portal modules**: client, consultant, admin can all access
- **Staff-only modules**: only consultant/admin can access; client is denied
- **Admin-only modules**: only admin; consultant and client are denied
- **Unknown module**: defaults to consultant-required (safe default)
- **isUUID**: valid v4 UUIDs accepted; empty string, short string, null, numbers rejected

### 2. Upload Security (`uploadSecurity.test.ts`)
Full coverage of `src/lib/uploadSecurity.ts`.

- **MIME type validation**: 5 accepted types (PDF, JPEG, PNG, CSV, XLSX) + 6 rejected (HTML, JS, SVG, exe, ZIP, unknown)
- **File size limits**: document 25 MB, image 10 MB, spreadsheet 15 MB — at-limit accepted, over-limit rejected
- **`isAllowedMimeType`**: boolean helper for allowed/disallowed sets
- **`safeExtensionFromMime`**: correct extensions; `bin` fallback for unknown; never returns dangerous extensions
- **`secureStoragePath`**: org-scoped UUID path, MIME-derived extension, unique on repeat calls, no path traversal, exactly 3 segments
- **`secureBenchmarkPath`**: slug/year/uuid format, traversal attack sanitized, slug truncated at 64 chars

### 3. Scoring Engine (`scoringEngine.test.ts`)
Full coverage of `src/services/scoringEngine.ts`.

- **`calculateTBHIScore`** with perfect/worst/empty FormData: score range (0-100), risk levels, completionPct
- **Score bounds**: overall score and each category score always in [0, 100]
- **Weighted sum**: `overallScore` equals sum of `weightedScore` across categories
- **CATEGORY_WEIGHTS**: sum to exactly 1.0
- **Specific category logic**: safety accidents, compliance ELD/filings, financial margin floor, operations on-time rate
- **`calculatedAt`**: valid ISO date string
- **`getRiskBand` / `getRiskLevel`**: parametrized for all 13 boundary cases; covers every integer 0-100
- **`calculateBenchmarkVariance`**: null p50 returns null, variance %, all 4 percentile brackets
- **`buildDbWeightMap`**: canonical weights preserved, unknown categories ignored, empty input
- **`buildScoreInsertRows`**: N+1 row count, overall row structure, all rows have correct IDs and status

### 4. Stripe / Payments (`payments.test.ts`)
Pure-logic tests for payment security concepts.

- **Webhook event fixtures**: shape validation for all 4 event types (checkout, subscription, invoice, payment_intent)
- **Metadata contracts**: `payment_intent_db_id`, `organization_id`, `product_name` present in checkout events
- **Idempotency guard**: `isEventAlreadyProcessed` returns true only for `status=processed` rows; false for null, failed, skipped
- **`isProduction` guard**: true for "production" (case-insensitive); false for development/staging/test/empty
- **Audit log shape**: never contains card data fields; result must be valid enum; required fields present
- **Event ID uniqueness**: all 4 fixture events have distinct IDs

### 5. React Hooks (`hooks.test.ts`)
Integration tests using RTL `renderHook` with a mocked Supabase client.

- **`usePaymentProducts`**: loading state on mount, products loaded on success, error set on failure, empty array on null data
- **`usePaymentIntent`**: null intentId → not loading, intent loaded by ID, null on not-found, `poll()` returns updated intent, `poll()` returns null for null ID
- **`useOrganization`**: null organization when no profile; fetch triggered when profile has `organization_id`

---

## Mock Supabase Client (`src/test/mocks/supabase.ts`)

`createMockSupabase()` returns a full chainable mock:
- `from()` → chainable query builder with `select`, `eq`, `order`, `single`, `maybeSingle`, etc.
- `storage.from()` → upload, remove, createSignedUrl, download
- `auth` → getUser, signOut, onAuthStateChange
- `functions.invoke` → configurable resolved value

Override any method per-test with `mockClient.from.mockReturnValue(...)`.

---

## Fixtures (`src/test/fixtures/index.ts`)

| Export | Description |
|--------|-------------|
| `ORG_ID_A/B` | Deterministic org UUIDs |
| `USER_ID_A/B` | Deterministic user UUIDs |
| `ASSESSMENT_ID` | Deterministic assessment UUID |
| `mockProfile` | Client role profile |
| `mockStaffProfile` | Consultant role profile |
| `mockProduct` | Billing product |
| `mockPaymentIntent` | Pending payment intent |
| `perfectFormData` | All fields answered optimally → ~100 score |
| `worstFormData` | All fields answered worst-case → < 30 score |
| `emptyFormData` | Empty `{}` → 0 score |
| `stripeCheckoutCompletedEvent` | `checkout.session.completed` fixture |
| `stripeSubscriptionDeletedEvent` | `customer.subscription.deleted` fixture |
| `stripeInvoiceFailedEvent` | `invoice.payment_failed` fixture |
| `stripePaymentIntentFailedEvent` | `payment_intent.payment_failed` fixture |
| `makeFile(name, type, bytes)` | Construct a mock `File` object |

---

## What Is Not Covered (Manual QA Required)

| Area | Why Not Automated |
|------|------------------|
| Full auth flow (signIn/signOut) | Requires live Supabase auth instance |
| Edge Function execution | Runs in Deno — not testable in Vitest/jsdom |
| Stripe webhook signature | Requires real Stripe key to sign test payloads |
| RLS enforcement | Requires live Postgres with RLS enabled |
| File upload to real storage | Requires live Supabase storage bucket |
| UI navigation/routing | Route-level integration tests not yet written |

---

## CI Integration

Add to `.github/workflows/ci.yml` (or equivalent):

```yaml
- name: Type check
  run: npm run typecheck

- name: Lint
  run: npm run lint

- name: Test
  run: npm test

- name: Build
  run: npm run build
```

All four steps must pass before merging to main.
