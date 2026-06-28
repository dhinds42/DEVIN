# Payments Security

## Overview

All payment workflows run through a single Supabase Edge Function (`stripe-checkout`) with three routing paths: webhook handling, simulated payments (dev only), and checkout session creation. Payment state is **only ever written from server-side verified Stripe events** — the client never marks a payment as succeeded.

---

## Required Environment Variables

| Variable | Purpose | Required |
|---|---|---|
| `STRIPE_SECRET_KEY` | Stripe API key for creating checkout sessions | Production |
| `STRIPE_WEBHOOK_SECRET` | Webhook signature verification secret | Production (mandatory) |
| `APP_URL` | Base URL for success/cancel redirects | Production |
| `SUPABASE_URL` | Supabase project URL | Always |
| `SUPABASE_SERVICE_ROLE_KEY` | Service role for server-side DB writes | Always |

If `STRIPE_WEBHOOK_SECRET` is absent in production, webhooks are rejected with HTTP 500 — payment events will not be processed until it is configured.

---

## Webhook Setup

1. In the Stripe Dashboard, create a webhook endpoint pointing to:
   ```
   https://<project-ref>.supabase.co/functions/v1/stripe-checkout/webhook
   ```

2. Subscribe to these event types:
   - `checkout.session.completed`
   - `customer.subscription.created`
   - `customer.subscription.updated`
   - `customer.subscription.deleted`
   - `invoice.payment_succeeded`
   - `invoice.payment_failed`
   - `payment_intent.succeeded`
   - `payment_intent.payment_failed`

3. Copy the Signing Secret from the webhook config and store it as `STRIPE_WEBHOOK_SECRET` in Supabase Edge Function secrets.

---

## Webhook Signature Verification

Every incoming webhook is verified before any processing occurs:

```typescript
// Body is read as raw text — NEVER parsed before verification
const body = await req.text();
event = stripe.webhooks.constructEvent(body, sig, webhookSecret);
```

- Invalid or missing signatures return HTTP **400** immediately
- In development (non-production, no `STRIPE_WEBHOOK_SECRET` set), unverified events are accepted for local testing
- In production without `STRIPE_WEBHOOK_SECRET`, the function returns HTTP **500** and logs an error — no events are processed

---

## Idempotency

Every processed Stripe event is recorded in `stripe_webhook_events` by `stripe_event_id` (unique constraint):

1. Before processing: check if `stripe_event_id` already exists with `status = 'processed'`
2. If duplicate: return `{ received: true, duplicate: true }` with HTTP 200 (Stripe stops retrying)
3. If new: process the event, then upsert the record with `status = 'processed'`
4. If processing fails: upsert with `status = 'failed'` and return HTTP 500 (Stripe will retry)

This prevents duplicate records from Stripe's retry mechanism (which can deliver the same event 3+ times).

---

## Payment Audit Logging

Every significant payment action writes to `payment_audit_logs`:

| Field | Description |
|---|---|
| `organization_id` | Tenant that the payment belongs to |
| `user_id` | Auth user who initiated the action (if available) |
| `stripe_event_id` | Stripe's event ID (for cross-referencing) |
| `event_type` | Stripe event type or internal action name |
| `action` | Specific action taken (e.g., `checkout_initiated`) |
| `payment_intent_id` | Internal DB payment intent UUID |
| `stripe_object_id` | Stripe-side object ID (session, subscription, etc.) |
| `result` | `success`, `failure`, `skipped`, or `duplicate` |
| `error_message` | Failure reason (never contains card data or PII) |
| `metadata` | Contextual data (product slug, amounts — never raw Stripe payloads) |

Never logged: card numbers, CVV, full customer PII, raw webhook bodies, secrets.

---

## Server-Side Source of Truth

Payment completion is **confirmed exclusively server-side**:

- The checkout success page polls `payment_intents.status` — it shows success only when the DB record reads `succeeded` or `portal_unlocked_at` is set
- The DB is only written by the webhook handler after `stripe.webhooks.constructEvent` succeeds
- There is no URL parameter, client-side flag, or query string value that can mark a payment as succeeded
- The `simulate_success` action (dev only) calls the Edge Function via an authenticated request — it cannot be triggered without a valid user JWT

---

## Simulated Payments (Development Only)

| Guard | Mechanism |
|---|---|
| Edge Function guard | `isProduction()` check — `simulate_success` returns HTTP 403 if `DENO_ENV=production` or `ENVIRONMENT=production` |
| Client guard | `import.meta.env.DEV` check in `usePayments.ts` — `simulateSuccess()` returns `{ success: false }` immediately in production builds |
| Endpoint routing | `simulateSuccess` calls the `simulate_success` action (authenticated), **never** the `/webhook` endpoint directly |

No simulated payment path exists in a production build.

---

## Handled Stripe Event Types

| Event | Action |
|---|---|
| `checkout.session.completed` | Runs full post-payment workflow: marks intent succeeded, creates assessment, subscription (if recurring), invoice, consultant notification |
| `customer.subscription.created` | Upserts `billing_subscriptions` status and period dates |
| `customer.subscription.updated` | Same as above |
| `customer.subscription.deleted` | Sets subscription status to `cancelled` |
| `invoice.payment_succeeded` | Updates `billing_invoices` status to `paid` |
| `invoice.payment_failed` | Updates invoice to `failed`, subscription to `past_due` |
| `payment_intent.succeeded` | Syncs `stripe_payment_intent_id` on matching record |
| `payment_intent.payment_failed` | Sets intent status to `failed` with error message |
| All others | Acknowledged with HTTP 200, logged, no action taken |

---

## Retry Safety

- Webhook returns HTTP **500** only when processing actually failed (so Stripe retries)
- Webhook returns HTTP **200** for duplicate events and unhandled event types (Stripe does not retry)
- Idempotency check runs before any DB writes — retried events that already succeeded are no-ops
- `runPostPaymentWorkflow` is not called for intents already in `succeeded` status in the `simulate_success` path

---

## Checkout Session Security

- Checkout creation requires a valid user JWT (`requireAuth`)
- `organizationId` is derived from the JWT — never trusted from the request body
- `profileId` is looked up server-side via `profiles.user_id = auth.uid()`
- Product price is always read from the database — the client only sends a `productId` (UUID)
- Placeholder price IDs (`price_starter`, `price_professional`, etc.) are detected and replaced with `price_data` to prevent accidental use of dev fixtures in production
- Success/cancel URLs are assembled from `APP_URL` (server-side env var) — not from client-provided values

---

## Remaining Risks

1. **`stripe_payment_intent_id` match in `payment_intent.succeeded`** — this event fires only after `checkout.session.completed` has already written `stripe_payment_intent_id`. If the webhook order is reversed (race condition), the update is a no-op. Low risk in practice; acceptable given Stripe's ordering guarantees.

2. **No subscription usage/metering sync** — `billing_subscriptions.current_period_end` is calculated locally. If the subscription is paused or has a trial in Stripe, the local record may drift. Mitigation: reconcile via `customer.subscription.updated` events (already handled).

3. **No Stripe customer deduplication** — a new Stripe customer is created per checkout session (via `customer_email`). For repeat buyers, Stripe will create duplicate customers. Mitigation: pass `customer` ID on repeat checkouts (future work).

4. **Webhook secret rotation** — `STRIPE_WEBHOOK_SECRET` rotation requires updating the Supabase secret and the Stripe webhook config in sync. A brief gap between updates will cause signature failures. Mitigation: Stripe's 72-hour tolerance window; keep rotation windows short.
