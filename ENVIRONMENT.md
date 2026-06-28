# Environment Variables Reference

This document catalogs every environment variable the application reads, their source, and whether they are required or optional.

---

## Summary

| Variable | Context | Required | Secret |
|----------|---------|----------|--------|
| `VITE_SUPABASE_URL` | Client (Vite) | Yes | No |
| `VITE_SUPABASE_ANON_KEY` | Client (Vite) | Yes | No* |
| `SUPABASE_URL` | Edge Functions (Deno) | Yes | No |
| `SUPABASE_ANON_KEY` | Edge Functions (Deno) | Yes | No* |
| `SUPABASE_SERVICE_ROLE_KEY` | Edge Functions (Deno) | Yes | **Yes** |
| `STRIPE_SECRET_KEY` | Edge Functions (Deno) | Yes | **Yes** |
| `STRIPE_WEBHOOK_SECRET` | Edge Functions (Deno) | Yes | **Yes** |
| `OPENAI_API_KEY` | Edge Functions (Deno) | Yes** | **Yes** |
| `VITE_SENTRY_DSN` | Client (Vite) | No | No |
| `DENO_ENV` / `ENVIRONMENT` | Edge Functions (Deno) | No | No |

\* The anon key is designed to be public — it carries no privileges beyond what RLS allows.  
\*\* Required only when AI agent features are used.

---

## Client Variables (Vite / Browser)

These are bundled into the frontend at build time. They are visible in the browser DevTools and must never contain secrets.

### `VITE_SUPABASE_URL`

- **Value:** Your Supabase project URL (e.g. `https://abcxyz.supabase.co`)
- **Where set:** `.env` file (local) or hosting platform environment
- **Required:** Yes — the app throws on startup if absent
- **Secret:** No — the URL is inherently public

### `VITE_SUPABASE_ANON_KEY`

- **Value:** Your Supabase project's anonymous (public) JWT
- **Where set:** `.env` file (local) or hosting platform environment
- **Required:** Yes — the app throws on startup if absent
- **Secret:** No — the anon key is designed to be public; security is enforced by RLS policies

---

## Edge Function Variables (Deno Runtime)

These variables are injected into the Deno sandbox at function invocation time. They are never bundled into the frontend and are never accessible to the browser.

Set these via the Supabase dashboard: **Project Settings → Edge Functions → Secrets**.

### `SUPABASE_URL`

- **Value:** Same as `VITE_SUPABASE_URL`
- **Auto-injected:** Yes — Supabase injects this automatically into every Edge Function
- **Required:** Yes

### `SUPABASE_ANON_KEY`

- **Value:** Same as `VITE_SUPABASE_ANON_KEY`
- **Auto-injected:** Yes — Supabase injects this automatically
- **Required:** Yes

### `SUPABASE_SERVICE_ROLE_KEY`

- **Value:** Your Supabase project's service role JWT
- **Auto-injected:** Yes — Supabase injects this automatically
- **Required:** Yes — Edge Functions use this to bypass RLS for system writes (webhooks, workflow engine, etc.)
- **Secret:** **YES — never expose this in client code or logs**

### `STRIPE_SECRET_KEY`

- **Value:** `sk_live_...` (production) or `sk_test_...` (development)
- **Where set:** Supabase secrets
- **Required:** Yes — checkout and webhook verification require it
- **Secret:** **YES**
- **Production note:** Use `sk_live_...` only. Verify by checking the key prefix before deploy.

### `STRIPE_WEBHOOK_SECRET`

- **Value:** `whsec_...` from your Stripe webhook endpoint configuration
- **Where set:** Supabase secrets
- **Required:** Yes — webhook signature verification rejects all events if absent in production
- **Secret:** **YES**
- **How to obtain:** Stripe Dashboard → Developers → Webhooks → select endpoint → "Signing secret"

### `OPENAI_API_KEY`

- **Value:** `sk-...` from OpenAI platform
- **Where set:** Supabase secrets
- **Required:** Only when AI agent features are active
- **Secret:** **YES**
- **Fallback:** If absent, AI agent runs fail gracefully with an error; non-AI features continue to work

### `DENO_ENV` / `ENVIRONMENT`

- **Value:** `production` | `staging` | `development`
- **Where set:** Supabase secrets (optional)
- **Required:** No — defaults to non-production behavior if absent
- **Purpose:** Guards that disable simulated payment flows in production read this variable. Set to `production` on your live Supabase project.
- **Important:** If neither is set to `production`, the `simulate_success` endpoint remains enabled. Always set this in production.

---

## Client Monitoring Variable (Optional)

### `VITE_SENTRY_DSN`

- **Value:** `https://<key>@<org>.ingest.sentry.io/<project_id>`
- **Where set:** `.env` (local) or hosting platform environment
- **Required:** No — if absent, Sentry is silently disabled; no errors are thrown
- **Secret:** No — the DSN is safe to expose (it is a write-only ingest endpoint)
- **How to obtain:** sentry.io → Project → Settings → Client Keys (DSN)
- **Behavior:** When present, unhandled React render errors are captured via `AppErrorBoundary`; the sample rate is 10% in production and 100% in development

---

## Startup Validation

The application validates required environment variables at startup before mounting the React tree. This is implemented in two layers:

1. **`src/lib/supabase.ts`** — throws immediately on module import if `VITE_SUPABASE_URL` or `VITE_SUPABASE_ANON_KEY` is falsy.
2. **`src/main.tsx`** — checks both variables before calling `createRoot`. If either is missing, renders a human-readable error in the `<body>` and throws (preventing a blank white screen).

Both guards run before any React component renders, so a misconfigured deployment fails loudly with a clear message rather than silently.

---

## Local Development Setup

1. Copy `.env.example` to `.env` (if not present, create `.env` with the two variables below):

```bash
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key-here
```

2. The `.env` file is listed in `.gitignore` and must never be committed.

3. Edge Function secrets are managed separately — they do not live in `.env`.
   To set them locally for testing via `supabase functions serve`, create `supabase/functions/.env.local`.

---

## Production Secrets Checklist

Before deploying to production, verify all of the following are configured in your hosting platform and Supabase project secrets:

- [ ] `VITE_SUPABASE_URL` — set in hosting platform
- [ ] `VITE_SUPABASE_ANON_KEY` — set in hosting platform
- [ ] `STRIPE_SECRET_KEY` — set to `sk_live_...` in Supabase secrets
- [ ] `STRIPE_WEBHOOK_SECRET` — set to `whsec_...` from live Stripe endpoint
- [ ] `OPENAI_API_KEY` — set if AI features are enabled
- [ ] `DENO_ENV=production` — set in Supabase secrets to disable simulation paths
- [ ] `.env` file confirmed absent from repository (`git ls-files .env` returns nothing)

---

## Security Notes

- The service role key (`SUPABASE_SERVICE_ROLE_KEY`) bypasses all RLS policies. It is auto-injected into Edge Functions by Supabase — never pass it to client-side code.
- Stripe keys starting with `sk_test_` must never reach a production environment.
- No API keys, JWT tokens, or secrets are logged by the application's structured logger (`serverLogger.ts`). The redaction list in `src/utils/serverLogger.ts` covers all known secret key patterns.
