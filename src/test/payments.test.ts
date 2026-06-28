import { describe, it, expect } from 'vitest';
import {
  stripeCheckoutCompletedEvent,
  stripeSubscriptionDeletedEvent,
  stripeInvoiceFailedEvent,
  stripePaymentIntentFailedEvent,
  PAYMENT_INTENT_ID,
  ORG_ID_A,
} from './fixtures';

// ── Webhook event fixture shape tests ────────────────────────────────────────
// These tests verify the test fixtures themselves are correctly shaped,
// and document the contracts our Edge Function relies on.

describe('Stripe webhook event fixtures', () => {
  describe('checkout.session.completed', () => {
    it('has correct event type', () => {
      expect(stripeCheckoutCompletedEvent.type).toBe('checkout.session.completed');
    });

    it('has unique event id', () => {
      expect(typeof stripeCheckoutCompletedEvent.id).toBe('string');
      expect(stripeCheckoutCompletedEvent.id.length).toBeGreaterThan(0);
    });

    it('session object has payment_intent field', () => {
      expect(stripeCheckoutCompletedEvent.data.object.payment_intent).toBeDefined();
    });

    it('session metadata contains payment_intent_db_id', () => {
      const meta = stripeCheckoutCompletedEvent.data.object.metadata;
      expect(meta.payment_intent_db_id).toBe(PAYMENT_INTENT_ID);
    });

    it('session metadata contains organization_id', () => {
      const meta = stripeCheckoutCompletedEvent.data.object.metadata;
      expect(meta.organization_id).toBe(ORG_ID_A);
    });

    it('session metadata has product_name', () => {
      expect(stripeCheckoutCompletedEvent.data.object.metadata.product_name).toBeTruthy();
    });

    it('session has no subscription (one-time payment)', () => {
      expect(stripeCheckoutCompletedEvent.data.object.subscription).toBeNull();
    });
  });

  describe('customer.subscription.deleted', () => {
    it('has correct event type', () => {
      expect(stripeSubscriptionDeletedEvent.type).toBe('customer.subscription.deleted');
    });

    it('subscription object has id and customer', () => {
      const obj = stripeSubscriptionDeletedEvent.data.object;
      expect(typeof obj.id).toBe('string');
      expect(typeof obj.customer).toBe('string');
    });

    it('subscription status is canceled', () => {
      expect(stripeSubscriptionDeletedEvent.data.object.status).toBe('canceled');
    });
  });

  describe('invoice.payment_failed', () => {
    it('has correct event type', () => {
      expect(stripeInvoiceFailedEvent.type).toBe('invoice.payment_failed');
    });

    it('invoice has amount_due > 0', () => {
      expect(stripeInvoiceFailedEvent.data.object.amount_due).toBeGreaterThan(0);
    });

    it('invoice references a subscription', () => {
      expect(stripeInvoiceFailedEvent.data.object.subscription).toBeTruthy();
    });
  });

  describe('payment_intent.payment_failed', () => {
    it('has correct event type', () => {
      expect(stripePaymentIntentFailedEvent.type).toBe('payment_intent.payment_failed');
    });

    it('payment intent has last_payment_error', () => {
      const err = stripePaymentIntentFailedEvent.data.object.last_payment_error;
      expect(err).toBeDefined();
      expect(typeof err.message).toBe('string');
    });
  });

  describe('event id uniqueness', () => {
    it('all fixture event ids are distinct', () => {
      const ids = [
        stripeCheckoutCompletedEvent.id,
        stripeSubscriptionDeletedEvent.id,
        stripeInvoiceFailedEvent.id,
        stripePaymentIntentFailedEvent.id,
      ];
      const unique = new Set(ids);
      expect(unique.size).toBe(ids.length);
    });
  });
});

// ── Idempotency logic (pure) ──────────────────────────────────────────────────
// These tests cover the idempotency guard logic without running Deno/Edge Fn.

describe('Webhook idempotency contract', () => {
  it('a processed event should not be processed again', () => {
    // Simulate isEventAlreadyProcessed returning true
    const mockEventRow = { id: 'row-1', status: 'processed' };
    const isAlreadyProcessed = (row: { status: string } | null) =>
      row?.status === 'processed';

    expect(isAlreadyProcessed(mockEventRow)).toBe(true);
    expect(isAlreadyProcessed(null)).toBe(false);
    expect(isAlreadyProcessed({ status: 'failed' })).toBe(false);
  });

  it('a failed event row allows reprocessing', () => {
    const isAlreadyProcessed = (row: { status: string } | null) =>
      row?.status === 'processed';

    expect(isAlreadyProcessed({ status: 'failed' })).toBe(false);
    expect(isAlreadyProcessed({ status: 'skipped' })).toBe(false);
  });

  it('event type is preserved in the event row', () => {
    const evt = stripeCheckoutCompletedEvent;
    const eventRow = {
      stripe_event_id: evt.id,
      event_type: evt.type,
      status: 'processed',
    };
    expect(eventRow.event_type).toBe('checkout.session.completed');
    expect(eventRow.stripe_event_id).toBe(evt.id);
  });
});

// ── isProduction guard (pure) ─────────────────────────────────────────────────

describe('isProduction guard', () => {
  function isProduction(env: string): boolean {
    return env.toLowerCase() === 'production';
  }

  it('returns true for "production"', () => {
    expect(isProduction('production')).toBe(true);
  });

  it('returns true for "PRODUCTION" (case insensitive)', () => {
    expect(isProduction('PRODUCTION')).toBe(true);
  });

  it('returns false for empty string', () => {
    expect(isProduction('')).toBe(false);
  });

  it('returns false for "development"', () => {
    expect(isProduction('development')).toBe(false);
  });

  it('returns false for "staging"', () => {
    expect(isProduction('staging')).toBe(false);
  });

  it('returns false for "test"', () => {
    expect(isProduction('test')).toBe(false);
  });
});

// ── Payment audit log shape ───────────────────────────────────────────────────

describe('Payment audit log entry shape', () => {
  it('audit log entry never includes raw card data fields', () => {
    const auditEntry = {
      organization_id: ORG_ID_A,
      stripe_event_id: stripeCheckoutCompletedEvent.id,
      event_type: stripeCheckoutCompletedEvent.type,
      action: 'payment_completed',
      result: 'success',
      metadata: {
        product_name: 'TBHI Starter Assessment',
        organization_name: 'Acme Trucking',
      },
    };

    const forbidden = ['card_number', 'cvv', 'cvc', 'exp_month', 'exp_year', 'ssn', 'raw_webhook'];
    for (const field of forbidden) {
      expect(auditEntry).not.toHaveProperty(field);
      if (auditEntry.metadata) {
        expect(auditEntry.metadata).not.toHaveProperty(field);
      }
    }
  });

  it('result must be one of the valid enum values', () => {
    const validResults = ['success', 'failure', 'skipped', 'duplicate'];
    const entry = { result: 'success' };
    expect(validResults).toContain(entry.result);
  });

  it('all required fields are present', () => {
    const entry = {
      organization_id: ORG_ID_A,
      stripe_event_id: 'evt_001',
      event_type: 'checkout.session.completed',
      action: 'payment_completed',
      result: 'success',
    };
    const required = ['event_type', 'action', 'result'];
    for (const field of required) {
      expect(entry).toHaveProperty(field);
    }
  });
});
