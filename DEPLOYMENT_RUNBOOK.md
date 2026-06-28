# DEPLOYMENT RUNBOOK

## Pre-Deployment Checklist

### Environment Setup
- [ ] `VITE_SUPABASE_URL` set in hosting platform environment
- [ ] `VITE_SUPABASE_ANON_KEY` set in hosting platform environment
- [ ] All Supabase Edge Function secrets set via `supabase secrets set`:
  - `STRIPE_SECRET_KEY`
  - `STRIPE_WEBHOOK_SECRET`
  - `OPENAI_API_KEY` (or `ANTHROPIC_API_KEY`)
  - Any third-party API keys (FMCSA, IRS, etc.)
- [ ] `.env` file NOT committed to repository
- [ ] Database migrations applied: `supabase db push` or migration runner

### Build Verification
```bash
npm run typecheck   # Must pass — zero type errors
npm run lint        # Must pass — zero ESLint errors
npm test            # Must pass — all tests green
npm run build       # Must succeed — zero errors
```

Optional — check coverage before each release:
```bash
npm run test:coverage   # Generates coverage/index.html
```

### Database Verification
```bash
# Verify all migrations applied
SELECT filename FROM supabase_migrations.schema_migrations ORDER BY filename;

# Check for permissive RLS policies (should return 0 rows on sensitive tables)
SELECT tablename, policyname FROM pg_policies
WHERE (qual::text = 'true' OR with_check::text = 'true')
  AND tablename NOT IN ('feature_flags', 'billing_products');
```

### Edge Function Deployment
```bash
# Deploy all edge functions
supabase functions deploy agent-runner
supabase functions deploy report-generator
supabase functions deploy stripe-checkout
supabase functions deploy key-vault
supabase functions deploy api-test-runner
supabase functions deploy document-extractor
```

### Stripe Configuration
- [ ] Stripe webhook endpoint registered: `https://<project>.supabase.co/functions/v1/stripe-checkout`
- [ ] Webhook events enabled: `checkout.session.completed`, `payment_intent.payment_failed`, `customer.subscription.created`, `customer.subscription.deleted`
- [ ] Webhook signing secret copied to Supabase secrets

---

## Deployment Steps

1. **Merge to main** — all CI checks must pass
2. **Apply database migrations** — run migration scripts in order
3. **Deploy edge functions** — see commands above
4. **Deploy frontend** — trigger hosting platform build from main
5. **Smoke test** (see below)
6. **Monitor error logs** — watch Supabase logs and frontend error tracking for 30 minutes

---

## Smoke Test Checklist

- [ ] Landing page loads
- [ ] Login with test admin account succeeds
- [ ] Dashboard renders with widgets
- [ ] Assessment creation flow completes
- [ ] Document upload (PDF) succeeds
- [ ] Report generation completes
- [ ] Client portal accessible with client account
- [ ] Checkout page loads (Stripe test mode)
- [ ] Server logs page shows recent entries

---

## Post-Deployment Monitoring

- Supabase dashboard → Logs → Edge Functions (watch for 5xx errors)
- Supabase dashboard → Database → Logs (watch for RLS violations)
- Frontend error tracking (Sentry or equivalent)
- Monitor `server_logs` table for `severity = 'error'` or `severity = 'critical'`
