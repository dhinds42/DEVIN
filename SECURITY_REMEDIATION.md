# SECURITY REMEDIATION

## Status: In Progress

---

## Completed

### 1. `new Function()` / eval removed
**File:** `src/components/engines/ScoringEngine.tsx`
**Fix:** Replaced with a safe recursive-descent expression parser. Only allows: numeric literals, named variables (must exist in the inputs map), arithmetic operators `+`, `-`, `*`, `/`, `^`, and parentheses. Any unrecognized character or unknown variable name returns `null` — no execution path to arbitrary JavaScript.

### 2. Simulated payment flows gated to DEV
**Files:** `src/hooks/usePayments.ts`, `src/pages/checkout/CheckoutSuccessPage.tsx`
**Fix:** Both `simulateSuccess()` and the `simulate_success` edge function call are now gated with `import.meta.env.DEV`. In a production Vite build (`NODE_ENV=production`), these code paths are dead code and will be tree-shaken by the bundler.

---

## Required Actions Before Production

### 3. RLS Policy Audit
Run the following query and remediate any permissive policies on sensitive tables:

```sql
SELECT schemaname, tablename, policyname, cmd, qual, with_check
FROM pg_policies
WHERE qual::text = 'true' OR with_check::text = 'true'
ORDER BY tablename;
```

Sensitive tables requiring strict tenant isolation:
- `api_keys`, `api_vault_entries` — must require `auth.uid()` ownership
- `benchmark_data`, `benchmark_import_staging` — must scope to org
- `documents`, `document_versions` — must scope to org
- `payment_intents`, `billing_products` — payment intents must scope to org
- `server_logs` — must be append-only from client (no UPDATE/DELETE)
- `audit_logs` — must be append-only from client
- `ai_agent_runs`, `llm_calls` — must scope to org
- `reports`, `assessments` — must scope to org

Replacement pattern for organization-scoped tables:
```sql
-- SELECT
CREATE POLICY "select_own_org" ON <table> FOR SELECT TO authenticated
  USING (organization_id = (
    SELECT organization_id FROM profiles WHERE user_id = auth.uid()
  ));

-- INSERT
CREATE POLICY "insert_own_org" ON <table> FOR INSERT TO authenticated
  WITH CHECK (organization_id = (
    SELECT organization_id FROM profiles WHERE user_id = auth.uid()
  ));
```

### 4. Edge Function JWT Validation
Every edge function must include this guard before processing:

```typescript
const authHeader = req.headers.get('Authorization');
if (!authHeader) return new Response('Unauthorized', { status: 401, headers: corsHeaders });

const supabaseClient = createClient(
  Deno.env.get('SUPABASE_URL')!,
  Deno.env.get('SUPABASE_ANON_KEY')!,
  { global: { headers: { Authorization: authHeader } } }
);
const { data: { user }, error } = await supabaseClient.auth.getUser();
if (error || !user) return new Response('Unauthorized', { status: 401, headers: corsHeaders });
```

Functions to audit:
- `stripe-checkout` — must verify user before creating session
- `agent-runner` — must verify user and org membership
- `report-generator` — must verify user and org membership
- `key-vault` — must verify user; service-role operations must be scoped
- `api-test-runner` — must verify user
- `document-extractor` — must verify user and org

### 5. Stripe Webhook Signature Verification
The `stripe-checkout` webhook handler must verify the Stripe signature:

```typescript
const signature = req.headers.get('stripe-signature');
const webhookSecret = Deno.env.get('STRIPE_WEBHOOK_SECRET');
// Use stripe.webhooks.constructEvent(body, signature, webhookSecret)
```

Without this, any actor can POST to the webhook endpoint and mark payments as succeeded.

### 6. Upload Filename Security
**File:** `src/hooks/useDocuments.ts` — `uploadFiles()` function

Current behavior uses timestamp + original filename. Required behavior:
```typescript
const ext = file.name.split('.').pop()?.toLowerCase().replace(/[^a-z0-9]/g, '') || 'bin';
const safeName = `${crypto.randomUUID()}.${ext}`;
```

Also add MIME type allowlist:
```typescript
const ALLOWED_MIME_TYPES = new Set([
  'application/pdf', 'image/jpeg', 'image/png',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.ms-excel', 'text/csv',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
]);
if (!ALLOWED_MIME_TYPES.has(file.type)) throw new Error(`File type ${file.type} not allowed`);
const MAX_SIZE = 50 * 1024 * 1024; // 50 MB
if (file.size > MAX_SIZE) throw new Error(`File too large (max 50 MB)`);
```

### 7. Formula Storage Validation
Add a database trigger or CHECK constraint to prevent storing unsafe formula expressions. At minimum, formulas stored in `formula_library` should be validated by the same safe evaluator before being saved.

---

## Secrets Management

- All secrets (`STRIPE_SECRET_KEY`, `OPENAI_API_KEY`, etc.) must be stored as Supabase Edge Function secrets, not in `.env` files committed to source control.
- Run `supabase secrets list` to verify what is currently set.
- The `.env` file should contain only `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` (public-safe values).
- Rotate any keys that may have been committed.
