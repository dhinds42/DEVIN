-- Phase 13: Billing Workflow Definitions
-- Seed the Purchase → Portal activation workflow chain into workflow_definitions

INSERT INTO workflow_definitions (
  name, slug, category, description,
  trigger_type, trigger_config,
  workflow_type, version, workflow_json,
  is_active, is_template, run_count
)
SELECT v.name, v.slug, v.category, v.description,
       v.trigger_type, v.trigger_config,
       v.workflow_type, v.version, v.workflow_json,
       v.is_active, v.is_template, v.run_count
FROM (VALUES
  (
    'Payment Received — Assessment & Portal Activation',
    'payment-received-workflow',
    'Billing',
    'Triggered on successful Stripe payment. Creates the assessment record, unlocks client portal access, creates billing subscription (for recurring plans), logs invoice, and notifies the consultant.',
    'webhook',
    '{"event": "checkout.session.completed", "source": "stripe", "endpoint": "/functions/v1/stripe-checkout/webhook"}'::jsonb,
    'automation', '1.0',
    '{
      "steps": [
        {"id":"step_1","name":"Verify Payment Intent","type":"database_lookup","table":"payment_intents"},
        {"id":"step_2","name":"Mark Payment Succeeded","type":"database_update","table":"payment_intents","fields":["status","stripe_checkout_session_id","stripe_customer_id"]},
        {"id":"step_3","name":"Create Assessment","type":"database_insert","table":"assessments","fields":["organization_id","status","payment_intent_id"]},
        {"id":"step_4","name":"Unlock Portal Access","type":"database_update","table":"payment_intents","fields":["assessment_id","portal_unlocked_at"]},
        {"id":"step_5","name":"Create Billing Subscription (if recurring)","type":"conditional_database_insert","table":"billing_subscriptions","condition":"product.billing_type IN (monthly, subscription)"},
        {"id":"step_6","name":"Log Invoice","type":"database_insert","table":"billing_invoices","fields":["organization_id","product_id","status","amount_cents","paid_at"]},
        {"id":"step_7","name":"Notify Consultant","type":"database_insert","table":"consultant_notifications","fields":["organization_id","notification_type","title","body"]},
        {"id":"step_8","name":"Mark Consultant Notified","type":"database_update","table":"payment_intents","fields":["consultant_notified_at"]}
      ]
    }'::jsonb,
    true, true, 0
  ),
  (
    'Subscription Renewal — Invoice & Alert',
    'subscription-renewal-workflow',
    'Billing',
    'Triggered on Stripe invoice.payment_succeeded for subscription renewals. Updates current period dates and logs the renewal invoice.',
    'webhook',
    '{"event": "invoice.payment_succeeded", "source": "stripe", "endpoint": "/functions/v1/stripe-checkout/webhook"}'::jsonb,
    'automation', '1.0',
    '{
      "steps": [
        {"id":"step_1","name":"Identify Subscription","type":"database_lookup","table":"billing_subscriptions"},
        {"id":"step_2","name":"Update Period Dates","type":"database_update","table":"billing_subscriptions","fields":["current_period_start","current_period_end","status"]},
        {"id":"step_3","name":"Log Renewal Invoice","type":"database_insert","table":"billing_invoices","fields":["organization_id","product_id","stripe_invoice_id","status","amount_cents","amount_paid_cents","paid_at"]}
      ]
    }'::jsonb,
    true, true, 0
  ),
  (
    'Subscription Cancellation — Access Revocation',
    'subscription-cancel-workflow',
    'Billing',
    'Triggered on customer.subscription.deleted. Marks the subscription cancelled and notifies the consultant.',
    'webhook',
    '{"event": "customer.subscription.deleted", "source": "stripe", "endpoint": "/functions/v1/stripe-checkout/webhook"}'::jsonb,
    'automation', '1.0',
    '{
      "steps": [
        {"id":"step_1","name":"Find Subscription","type":"database_lookup","table":"billing_subscriptions"},
        {"id":"step_2","name":"Mark Cancelled","type":"database_update","table":"billing_subscriptions","fields":["status","cancelled_at"]},
        {"id":"step_3","name":"Notify Consultant","type":"database_insert","table":"consultant_notifications","fields":["organization_id","notification_type","title","body"]}
      ]
    }'::jsonb,
    true, true, 0
  ),
  (
    'Payment Failed — Retry & Alert',
    'payment-failed-workflow',
    'Billing',
    'Triggered on invoice.payment_failed. Marks subscription past_due, logs failed invoice, and alerts the consultant.',
    'webhook',
    '{"event": "invoice.payment_failed", "source": "stripe", "endpoint": "/functions/v1/stripe-checkout/webhook"}'::jsonb,
    'automation', '1.0',
    '{
      "steps": [
        {"id":"step_1","name":"Find Subscription","type":"database_lookup","table":"billing_subscriptions"},
        {"id":"step_2","name":"Mark Past Due","type":"database_update","table":"billing_subscriptions","fields":["status"]},
        {"id":"step_3","name":"Log Failed Invoice","type":"database_insert","table":"billing_invoices","fields":["organization_id","product_id","status","amount_cents"]},
        {"id":"step_4","name":"Alert Consultant","type":"database_insert","table":"consultant_notifications","fields":["organization_id","notification_type","title","body","metadata"]}
      ]
    }'::jsonb,
    true, true, 0
  )
) AS v(name, slug, category, description, trigger_type, trigger_config, workflow_type, version, workflow_json, is_active, is_template, run_count)
WHERE NOT EXISTS (
  SELECT 1 FROM workflow_definitions wd WHERE wd.slug = v.slug
);
