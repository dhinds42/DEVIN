import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";
import Stripe from "npm:stripe@14";
import { requireAuth, isUUID, jsonError } from "../_shared/auth.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json", ...corsHeaders },
  });
}

function isProduction(): boolean {
  const env = Deno.env.get("DENO_ENV") ?? Deno.env.get("ENVIRONMENT") ?? "";
  return env.toLowerCase() === "production";
}

// ── Idempotency helpers ──────────────────────────────────────────────────────

async function isEventAlreadyProcessed(
  db: ReturnType<typeof createClient>,
  stripeEventId: string,
): Promise<boolean> {
  const { data } = await db
    .from("stripe_webhook_events")
    .select("id, status")
    .eq("stripe_event_id", stripeEventId)
    .maybeSingle();
  return data?.status === "processed";
}

async function markEventProcessed(
  db: ReturnType<typeof createClient>,
  stripeEventId: string,
  eventType: string,
  status: "processed" | "failed" | "skipped",
  errorMessage?: string,
): Promise<void> {
  await db.from("stripe_webhook_events").upsert({
    stripe_event_id: stripeEventId,
    event_type: eventType,
    status,
    error_message: errorMessage ?? null,
    processed_at: new Date().toISOString(),
  }, { onConflict: "stripe_event_id", ignoreDuplicates: false });
}

// ── Audit log helper ─────────────────────────────────────────────────────────

async function auditLog(
  db: ReturnType<typeof createClient>,
  entry: {
    organization_id?: string | null;
    user_id?: string | null;
    stripe_event_id?: string | null;
    event_type: string;
    action: string;
    payment_intent_id?: string | null;
    stripe_object_id?: string | null;
    result: "success" | "failure" | "skipped" | "duplicate";
    error_message?: string | null;
    metadata?: Record<string, unknown>;
  },
): Promise<void> {
  await db.from("payment_audit_logs").insert({
    organization_id: entry.organization_id ?? null,
    user_id: entry.user_id ?? null,
    stripe_event_id: entry.stripe_event_id ?? null,
    event_type: entry.event_type,
    action: entry.action,
    payment_intent_id: entry.payment_intent_id ?? null,
    stripe_object_id: entry.stripe_object_id ?? null,
    result: entry.result,
    error_message: entry.error_message ?? null,
    metadata: entry.metadata ?? {},
  });
}

// ── Post-payment workflow ─────────────────────────────────────────────────────

async function runPostPaymentWorkflow(
  db: ReturnType<typeof createClient>,
  paymentIntentId: string,
  opts: {
    stripeCheckoutSessionId?: string;
    stripeCustomerId?: string;
    stripePaymentIntentId?: string;
    stripeSubscriptionId?: string;
    stripeInvoiceId?: string;
    organizationName?: string;
    productName?: string;
    simulated?: boolean;
  },
): Promise<{ assessmentId?: string }> {
  const { data: intent } = await db
    .from("payment_intents")
    .select("*, billing_products(slug, billing_type, billing_interval, name)")
    .eq("id", paymentIntentId)
    .single();

  if (!intent) return {};

  const product = intent.billing_products as Record<string, unknown>;

  await db.from("payment_intents").update({
    status: "succeeded",
    stripe_checkout_session_id: opts.stripeCheckoutSessionId ?? null,
    stripe_customer_id: opts.stripeCustomerId ?? null,
    stripe_payment_intent_id: opts.stripePaymentIntentId ?? null,
  }).eq("id", paymentIntentId);

  const { data: assessment } = await db.from("assessments").insert({
    organization_id: intent.organization_id,
    status: "pending",
    transportation_mode: "trucking",
    payment_intent_id: paymentIntentId,
  }).select("id").single();

  if (assessment) {
    await db.from("payment_intents").update({
      assessment_id: assessment.id,
      portal_unlocked_at: new Date().toISOString(),
    }).eq("id", paymentIntentId);
  }

  if (product?.billing_type === "monthly" || product?.billing_type === "subscription") {
    await db.from("billing_subscriptions").insert({
      organization_id: intent.organization_id,
      product_id: intent.product_id,
      stripe_customer_id: opts.stripeCustomerId ?? null,
      stripe_subscription_id: opts.stripeSubscriptionId ?? null,
      status: "active",
      amount_cents: intent.amount_cents,
      currency: intent.currency,
      billing_interval: "month",
      current_period_start: new Date().toISOString(),
      current_period_end: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
    });
  }

  await db.from("billing_invoices").insert({
    organization_id: intent.organization_id,
    product_id: intent.product_id,
    stripe_invoice_id: opts.stripeInvoiceId ?? null,
    status: "paid",
    amount_cents: intent.amount_cents,
    amount_paid_cents: intent.amount_cents,
    currency: intent.currency,
    paid_at: new Date().toISOString(),
    description: `Payment for ${opts.productName ?? (product?.name as string) ?? "TBHI Product"}${opts.simulated ? " (simulated)" : ""}`,
    line_items: [],
  });

  const orgName = opts.organizationName ?? (intent.metadata as Record<string, unknown>)?.organization_name as string ?? "A client";
  const pName = opts.productName ?? (product?.name as string) ?? "a TBHI product";

  await db.from("consultant_notifications").insert({
    organization_id: intent.organization_id,
    notification_type: "payment_received",
    title: "New Payment Received",
    body: `${orgName} purchased ${pName}. An assessment has been created and their portal is now active.`,
    metadata: {
      payment_intent_id: paymentIntentId,
      assessment_id: assessment?.id,
      amount_cents: intent.amount_cents,
      product_slug: product?.slug,
      simulated: opts.simulated ?? false,
    },
    is_read: false,
  });

  await db.from("payment_intents").update({
    consultant_notified_at: new Date().toISOString(),
  }).eq("id", paymentIntentId);

  return { assessmentId: assessment?.id };
}

// ── Main handler ─────────────────────────────────────────────────────────────

const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 200, headers: corsHeaders });

  const stripeKey = Deno.env.get("STRIPE_SECRET_KEY");
  const appUrl = Deno.env.get("APP_URL") ?? "http://localhost:5173";

  const db = createClient(supabaseUrl, serviceRoleKey);

  try {
    const url = new URL(req.url);
    const action = url.pathname.split("/").pop();

    // ── Stripe webhook handler ────────────────────────────────────────────────
    if (action === "webhook") {
      if (req.method !== "POST") return jsonError("Method not allowed", 405);
      if (!stripeKey) return json({ error: "Stripe not configured" }, 500);

      const stripe = new Stripe(stripeKey, { apiVersion: "2024-06-20" });
      const webhookSecret = Deno.env.get("STRIPE_WEBHOOK_SECRET");
      const sig = req.headers.get("stripe-signature") ?? "";

      // Body must be read as text BEFORE any parsing — required for signature verification
      const body = await req.text();

      let event: Stripe.Event;
      try {
        if (webhookSecret) {
          event = stripe.webhooks.constructEvent(body, sig, webhookSecret);
        } else if (!isProduction()) {
          event = JSON.parse(body) as Stripe.Event;
        } else {
          console.error("[stripe-checkout/webhook] STRIPE_WEBHOOK_SECRET not configured in production");
          return json({ error: "Webhook secret not configured" }, 500);
        }
      } catch (err) {
        console.error("[stripe-checkout/webhook] Signature verification failed:", err instanceof Error ? err.message : err);
        return json({ error: "Invalid signature" }, 400);
      }

      // Idempotency: skip events that have already been successfully processed
      if (event.id) {
        const alreadyProcessed = await isEventAlreadyProcessed(db, event.id);
        if (alreadyProcessed) {
          console.log(`[stripe-checkout/webhook] Duplicate event skipped: ${event.id} (${event.type})`);
          return json({ received: true, duplicate: true });
        }
      }

      try {
        await handleStripeEvent(db, event);
        if (event.id) {
          await markEventProcessed(db, event.id, event.type, "processed");
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Event processing failed";
        console.error(`[stripe-checkout/webhook] Processing error (${event.type}):`, msg);
        if (event.id) {
          await markEventProcessed(db, event.id, event.type, "failed", msg);
        }
        // Return 500 so Stripe retries the delivery
        return json({ error: "Event processing failed" }, 500);
      }

      return json({ received: true });
    }

    // ── Simulate success (non-production only) ───────────────────────────────
    if (action === "simulate_success") {
      if (req.method !== "POST") return jsonError("Method not allowed", 405);

      if (isProduction()) {
        return json({ error: "Simulation is not available in production" }, 403);
      }

      const auth = await requireAuth(req);
      if (auth instanceof Response) return auth;
      const { organizationId, userId } = auth;

      let rawBody: unknown;
      try { rawBody = await req.json(); } catch { return jsonError("Invalid JSON body", 400); }

      const { paymentIntentId } = rawBody as { paymentIntentId?: unknown };
      if (!isUUID(paymentIntentId)) return jsonError("paymentIntentId must be a valid UUID", 400);

      const { data: intent } = await db
        .from("payment_intents")
        .select("*, billing_products(slug, billing_type, billing_interval, name)")
        .eq("id", paymentIntentId)
        .eq("organization_id", organizationId)
        .single();

      if (!intent) return json({ error: "Payment intent not found" }, 404);
      if (intent.status === "succeeded") return json({ success: true, already: true });

      const product = intent.billing_products as Record<string, unknown>;

      try {
        const { assessmentId } = await runPostPaymentWorkflow(db, paymentIntentId, {
          organizationName: (intent.metadata as Record<string, unknown>)?.organization_name as string ?? undefined,
          productName: product?.name as string ?? undefined,
          simulated: true,
        });

        await auditLog(db, {
          organization_id: organizationId,
          user_id: userId,
          event_type: "simulate_success",
          action: "payment_simulated",
          payment_intent_id: paymentIntentId,
          result: "success",
          metadata: { product_slug: product?.slug, assessment_id: assessmentId },
        });

        return json({ success: true, assessmentId });
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Simulation failed";
        await auditLog(db, {
          organization_id: organizationId,
          user_id: userId,
          event_type: "simulate_success",
          action: "payment_simulated",
          payment_intent_id: paymentIntentId,
          result: "failure",
          error_message: msg,
        });
        return json({ success: false, error: "Simulation failed" }, 500);
      }
    }

    // ── Create checkout session ───────────────────────────────────────────────
    if (req.method !== "POST") return jsonError("Method not allowed", 405);

    const auth = await requireAuth(req);
    if (auth instanceof Response) return auth;
    const { organizationId, userId } = auth;

    let rawBody: unknown;
    try { rawBody = await req.json(); } catch { return jsonError("Invalid JSON body", 400); }

    const body = rawBody as {
      productId?: unknown;
      organizationName?: unknown;
      customerEmail?: unknown;
      successPath?: unknown;
      cancelPath?: unknown;
    };

    const { productId } = body;
    if (!isUUID(productId)) return jsonError("productId must be a valid UUID", 400);

    const organizationName = typeof body.organizationName === "string" ? body.organizationName : undefined;
    const customerEmail = typeof body.customerEmail === "string" ? body.customerEmail : undefined;
    const successPath = typeof body.successPath === "string" ? body.successPath : "/portal/checkout/success";
    const cancelPath = typeof body.cancelPath === "string" ? body.cancelPath : "/portal/checkout/cancel";

    const { data: profile } = await db
      .from("profiles")
      .select("id")
      .eq("user_id", userId)
      .single();
    const profileId = profile?.id;
    if (!profileId) return json({ error: "Profile not found" }, 403);

    const { data: product, error: prodErr } = await db
      .from("billing_products")
      .select("*")
      .eq("id", productId)
      .single();

    if (prodErr || !product) return json({ error: "Product not found" }, 404);

    const { data: intentRow } = await db.from("payment_intents").insert({
      organization_id: organizationId,
      profile_id: profileId,
      product_id: productId,
      amount_cents: product.amount_cents,
      currency: product.currency,
      status: "pending",
      metadata: {
        product_name: product.name,
        product_slug: product.slug,
        organization_name: organizationName,
      },
    }).select("id").single();

    const dbIntentId = intentRow?.id;

    await auditLog(db, {
      organization_id: organizationId,
      user_id: userId,
      event_type: "checkout_session_created",
      action: "checkout_initiated",
      payment_intent_id: dbIntentId ?? null,
      result: "success",
      metadata: { product_id: productId, product_slug: product.slug },
    });

    if (!stripeKey) {
      return json({
        mode: "simulated",
        paymentIntentId: dbIntentId,
        message: "Stripe not configured. Payment simulated for development.",
        simulatedSuccessUrl: `${appUrl}/portal/checkout/success?intent=${dbIntentId}&simulated=true`,
      });
    }

    const stripe = new Stripe(stripeKey, { apiVersion: "2024-06-20" });
    const isSubscription = product.product_type === "subscription";
    const successUrl = `${appUrl}${successPath}?intent=${dbIntentId}&session_id={CHECKOUT_SESSION_ID}`;
    const cancelUrl  = `${appUrl}${cancelPath}`;

    const sessionParams: Stripe.Checkout.SessionCreateParams = {
      mode: isSubscription ? "subscription" : "payment",
      customer_email: customerEmail,
      line_items: [{
        price_data: {
          currency: product.currency,
          unit_amount: product.amount_cents,
          ...(isSubscription ? { recurring: { interval: "month" } } : {}),
          product_data: {
            name: product.name,
            description: product.description ?? undefined,
            metadata: { tbhi_product_id: productId, slug: product.slug },
          },
        },
        quantity: 1,
      }],
      metadata: {
        payment_intent_db_id: dbIntentId ?? "",
        product_id: productId,
        organization_id: organizationId,
        profile_id: profileId,
        product_name: product.name,
        product_slug: product.slug,
        organization_name: organizationName ?? "",
      },
      success_url: successUrl,
      cancel_url: cancelUrl,
      allow_promotion_codes: true,
    };

    // Only use a pre-configured Stripe price ID if it's a real one (not a dev placeholder)
    const stripePriceId = product.stripe_price_id as string | null;
    if (
      stripePriceId &&
      stripePriceId.startsWith("price_") &&
      !["price_starter", "price_professional", "price_premium", "price_monitoring"].some(p => stripePriceId.startsWith(p))
    ) {
      sessionParams.line_items = [{ price: stripePriceId, quantity: 1 }];
    }

    const session = await stripe.checkout.sessions.create(sessionParams);

    await db.from("payment_intents").update({
      stripe_checkout_session_id: session.id,
      status: "processing",
    }).eq("id", dbIntentId);

    return json({
      mode: "stripe",
      checkoutUrl: session.url,
      sessionId: session.id,
      paymentIntentId: dbIntentId,
    });

  } catch (err: unknown) {
    console.error("[stripe-checkout] Unhandled error:", err instanceof Error ? err.message : err);
    return json({ error: "Internal server error" }, 500);
  }
});

// ── Stripe event dispatch ────────────────────────────────────────────────────

async function handleStripeEvent(
  db: ReturnType<typeof createClient>,
  event: Stripe.Event,
): Promise<void> {
  switch (event.type) {
    case "checkout.session.completed":
      await handleCheckoutSessionCompleted(db, event);
      break;
    case "customer.subscription.created":
    case "customer.subscription.updated":
      await handleSubscriptionUpsert(db, event);
      break;
    case "customer.subscription.deleted":
      await handleSubscriptionDeleted(db, event);
      break;
    case "invoice.payment_succeeded":
      await handleInvoicePaymentSucceeded(db, event);
      break;
    case "invoice.payment_failed":
      await handleInvoicePaymentFailed(db, event);
      break;
    case "payment_intent.succeeded":
      await handlePaymentIntentSucceeded(db, event);
      break;
    case "payment_intent.payment_failed":
      await handlePaymentIntentFailed(db, event);
      break;
    default:
      console.log(`[stripe-checkout/webhook] Unhandled event type acknowledged: ${event.type}`);
  }
}

async function handleCheckoutSessionCompleted(
  db: ReturnType<typeof createClient>,
  event: Stripe.Event,
): Promise<void> {
  const session = event.data.object as Stripe.Checkout.Session;
  const paymentIntentId = session.metadata?.payment_intent_db_id;

  if (!paymentIntentId || !isUUID(paymentIntentId)) {
    await auditLog(db, {
      stripe_event_id: event.id,
      event_type: event.type,
      action: "checkout_session_completed",
      stripe_object_id: session.id,
      result: "skipped",
      metadata: { reason: "no valid payment_intent_db_id in metadata" },
    });
    return;
  }

  const { assessmentId } = await runPostPaymentWorkflow(db, paymentIntentId, {
    stripeCheckoutSessionId: session.id,
    stripeCustomerId: typeof session.customer === "string" ? session.customer : undefined,
    stripePaymentIntentId: typeof session.payment_intent === "string" ? session.payment_intent : undefined,
    stripeSubscriptionId: typeof session.subscription === "string" ? session.subscription : undefined,
    stripeInvoiceId: typeof session.invoice === "string" ? session.invoice : undefined,
    organizationName: session.metadata?.organization_name ?? undefined,
    productName: session.metadata?.product_name ?? undefined,
  });

  await auditLog(db, {
    organization_id: session.metadata?.organization_id ?? null,
    stripe_event_id: event.id,
    event_type: event.type,
    action: "checkout_session_completed",
    payment_intent_id: paymentIntentId,
    stripe_object_id: session.id,
    result: "success",
    metadata: {
      assessment_id: assessmentId,
      product_name: session.metadata?.product_name,
    },
  });
}

async function handleSubscriptionUpsert(
  db: ReturnType<typeof createClient>,
  event: Stripe.Event,
): Promise<void> {
  const sub = event.data.object as Stripe.Subscription;
  const subRaw = sub as unknown as Record<string, number>;

  await db.from("billing_subscriptions")
    .update({
      status: sub.status,
      stripe_customer_id: typeof sub.customer === "string" ? sub.customer : null,
      current_period_start: new Date(subRaw.current_period_start * 1000).toISOString(),
      current_period_end: new Date(subRaw.current_period_end * 1000).toISOString(),
    })
    .eq("stripe_subscription_id", sub.id);

  await auditLog(db, {
    stripe_event_id: event.id,
    event_type: event.type,
    action: "subscription_upserted",
    stripe_object_id: sub.id,
    result: "success",
    metadata: { status: sub.status },
  });
}

async function handleSubscriptionDeleted(
  db: ReturnType<typeof createClient>,
  event: Stripe.Event,
): Promise<void> {
  const sub = event.data.object as Stripe.Subscription;

  await db.from("billing_subscriptions")
    .update({ status: "cancelled" })
    .eq("stripe_subscription_id", sub.id);

  await auditLog(db, {
    stripe_event_id: event.id,
    event_type: event.type,
    action: "subscription_cancelled",
    stripe_object_id: sub.id,
    result: "success",
    metadata: {},
  });
}

async function handleInvoicePaymentSucceeded(
  db: ReturnType<typeof createClient>,
  event: Stripe.Event,
): Promise<void> {
  const invoice = event.data.object as Stripe.Invoice;

  if (invoice.id) {
    await db.from("billing_invoices")
      .update({ status: "paid", paid_at: new Date().toISOString() })
      .eq("stripe_invoice_id", invoice.id);
  }

  await auditLog(db, {
    stripe_event_id: event.id,
    event_type: event.type,
    action: "invoice_paid",
    stripe_object_id: invoice.id ?? null,
    result: "success",
    metadata: {
      amount_paid: invoice.amount_paid,
      currency: invoice.currency,
    },
  });
}

async function handleInvoicePaymentFailed(
  db: ReturnType<typeof createClient>,
  event: Stripe.Event,
): Promise<void> {
  const invoice = event.data.object as Stripe.Invoice;

  if (invoice.id) {
    await db.from("billing_invoices")
      .update({ status: "failed" })
      .eq("stripe_invoice_id", invoice.id);
  }

  if (invoice.subscription) {
    await db.from("billing_subscriptions")
      .update({ status: "past_due" })
      .eq("stripe_subscription_id", invoice.subscription as string);
  }

  await auditLog(db, {
    stripe_event_id: event.id,
    event_type: event.type,
    action: "invoice_payment_failed",
    stripe_object_id: invoice.id ?? null,
    result: "failure",
    metadata: {
      amount_due: invoice.amount_due,
      currency: invoice.currency,
    },
  });
}

async function handlePaymentIntentSucceeded(
  db: ReturnType<typeof createClient>,
  event: Stripe.Event,
): Promise<void> {
  const pi = event.data.object as Stripe.PaymentIntent;

  // Only update if we have a matching record and it hasn't been completed yet
  await db.from("payment_intents")
    .update({ stripe_payment_intent_id: pi.id })
    .eq("stripe_payment_intent_id", pi.id)
    .neq("status", "succeeded");

  await auditLog(db, {
    stripe_event_id: event.id,
    event_type: event.type,
    action: "payment_intent_succeeded",
    stripe_object_id: pi.id,
    result: "success",
    metadata: { amount: pi.amount, currency: pi.currency },
  });
}

async function handlePaymentIntentFailed(
  db: ReturnType<typeof createClient>,
  event: Stripe.Event,
): Promise<void> {
  const pi = event.data.object as Stripe.PaymentIntent;
  const failureMessage = pi.last_payment_error?.message ?? "Payment failed";

  await db.from("payment_intents")
    .update({ status: "failed", error_message: failureMessage })
    .eq("stripe_payment_intent_id", pi.id);

  await auditLog(db, {
    stripe_event_id: event.id,
    event_type: event.type,
    action: "payment_intent_failed",
    stripe_object_id: pi.id,
    result: "failure",
    error_message: failureMessage,
    metadata: { amount: pi.amount, currency: pi.currency },
  });
}
