import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { createMockSupabase } from './mocks/supabase';
import {
  mockProduct,
  mockPaymentIntent,
  PRODUCT_ID,
  PAYMENT_INTENT_ID,
} from './fixtures';

// ── Module mocks — must be declared before imports that depend on them ────────

const mockClient = createMockSupabase();

vi.mock('../lib/supabase', () => ({ supabase: mockClient }));
vi.mock('../utils/serverLogger', () => ({
  logSecurityEvent: vi.fn(),
  logBillingEvent:  vi.fn(),
  logServerEvent:   vi.fn(),
  logRbacEvent:     vi.fn(),
  logApiEvent:      vi.fn(),
  logAiEvent:       vi.fn(),
  logWorkflowEvent: vi.fn(),
}));

// Bypass the query cache so each test sees its own fresh mock responses
vi.mock('../lib/queryCache', () => ({
  buildCacheKey: (_table: string, params: Record<string, unknown> = {}) =>
    `${_table}:${JSON.stringify(params)}`,
  fetchWithCache: async <T>(_key: string, fetcher: () => Promise<T>) => fetcher(),
  getCached: () => undefined,
  setCached: vi.fn(),
  invalidateTable: vi.fn(),
  clearCache: vi.fn(),
  cacheStats: () => ({ entries: 0, inFlight: 0 }),
}));

// ── Import hooks AFTER mocks ──────────────────────────────────────────────────

const { usePaymentProducts, usePaymentIntent } = await import('../hooks/usePayments');

// ── Helpers ───────────────────────────────────────────────────────────────────

function resetFrom() {
  mockClient.from.mockReturnValue({
    select: vi.fn().mockReturnThis(),
    eq: vi.fn().mockReturnThis(),
    order: vi.fn().mockResolvedValue({ data: null, error: null }),
    single: vi.fn().mockResolvedValue({ data: null, error: null }),
  });
}

// ── usePaymentProducts ────────────────────────────────────────────────────────

describe('usePaymentProducts', () => {
  beforeEach(() => resetFrom());

  it('starts loading and with empty products', () => {
    // Return a never-resolving promise so we can check the initial state
    mockClient.from.mockReturnValue({
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      order: vi.fn().mockReturnValue(new Promise(() => {})),
    });
    const { result } = renderHook(() => usePaymentProducts());
    expect(result.current.loading).toBe(true);
    expect(result.current.products).toEqual([]);
    expect(result.current.error).toBeNull();
  });

  it('loads products on mount', async () => {
    mockClient.from.mockReturnValue({
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      order: vi.fn().mockResolvedValue({ data: [mockProduct], error: null }),
    });

    const { result } = renderHook(() => usePaymentProducts());

    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(result.current.products).toHaveLength(1);
    expect(result.current.products[0].id).toBe(PRODUCT_ID);
    expect(result.current.error).toBeNull();
  });

  it('sets error when Supabase returns an error', async () => {
    mockClient.from.mockReturnValue({
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      order: vi.fn().mockResolvedValue({ data: null, error: { message: 'DB connection lost' } }),
    });

    const { result } = renderHook(() => usePaymentProducts());

    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(result.current.error).toBe('DB connection lost');
    expect(result.current.products).toEqual([]);
  });

  it('returns empty array when data is null with no error', async () => {
    mockClient.from.mockReturnValue({
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      order: vi.fn().mockResolvedValue({ data: null, error: null }),
    });

    const { result } = renderHook(() => usePaymentProducts());

    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(result.current.products).toEqual([]);
    expect(result.current.error).toBeNull();
  });
});

// ── usePaymentIntent ──────────────────────────────────────────────────────────

describe('usePaymentIntent', () => {
  beforeEach(() => resetFrom());

  it('returns null intent and loading=false when intentId is null', async () => {
    const { result } = renderHook(() => usePaymentIntent(null));
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.intent).toBeNull();
  });

  it('loads payment intent by id', async () => {
    mockClient.from.mockReturnValue({
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      single: vi.fn().mockResolvedValue({ data: mockPaymentIntent, error: null }),
    });

    const { result } = renderHook(() => usePaymentIntent(PAYMENT_INTENT_ID));

    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(result.current.intent).not.toBeNull();
    expect(result.current.intent?.id).toBe(PAYMENT_INTENT_ID);
  });

  it('sets intent to null when fetch returns null', async () => {
    mockClient.from.mockReturnValue({
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      single: vi.fn().mockResolvedValue({ data: null, error: { message: 'Not found' } }),
    });

    const { result } = renderHook(() => usePaymentIntent(PAYMENT_INTENT_ID));

    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(result.current.intent).toBeNull();
  });

  it('poll() fetches the latest intent state', async () => {
    const updated = { ...mockPaymentIntent, status: 'succeeded' as const };
    mockClient.from.mockReturnValue({
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      single: vi.fn().mockResolvedValue({ data: updated, error: null }),
    });

    const { result } = renderHook(() => usePaymentIntent(PAYMENT_INTENT_ID));

    await waitFor(() => expect(result.current.loading).toBe(false));

    const polled = await result.current.poll();
    expect(polled?.status).toBe('succeeded');
  });

  it('poll() returns null when intentId is null', async () => {
    const { result } = renderHook(() => usePaymentIntent(null));
    const polled = await result.current.poll();
    expect(polled).toBeNull();
  });
});
