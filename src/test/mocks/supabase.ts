import { vi } from 'vitest';

// Factory that returns a chainable mock query builder
function mockQuery(resolvedValue: { data: unknown; error: unknown } = { data: null, error: null }) {
  const builder = {
    select: vi.fn().mockReturnThis(),
    insert: vi.fn().mockReturnThis(),
    update: vi.fn().mockReturnThis(),
    upsert: vi.fn().mockReturnThis(),
    delete: vi.fn().mockReturnThis(),
    eq: vi.fn().mockReturnThis(),
    neq: vi.fn().mockReturnThis(),
    in: vi.fn().mockReturnThis(),
    order: vi.fn().mockReturnThis(),
    limit: vi.fn().mockReturnThis(),
    single: vi.fn().mockResolvedValue(resolvedValue),
    maybeSingle: vi.fn().mockResolvedValue(resolvedValue),
    then: (resolve: (v: typeof resolvedValue) => unknown) => Promise.resolve(resolvedValue).then(resolve),
  };
  return builder;
}

// Create a full Supabase client mock
export function createMockSupabase(overrides: Record<string, unknown> = {}) {
  const from = vi.fn().mockReturnValue(mockQuery());
  const invoke = vi.fn().mockResolvedValue({ data: null, error: null });

  const storage = {
    from: vi.fn().mockReturnValue({
      upload: vi.fn().mockResolvedValue({ data: { path: 'test/path.pdf' }, error: null }),
      remove: vi.fn().mockResolvedValue({ data: null, error: null }),
      createSignedUrl: vi.fn().mockResolvedValue({ data: { signedUrl: 'https://signed.url/test' }, error: null }),
      download: vi.fn().mockResolvedValue({ data: new Blob(['test']), error: null }),
    }),
  };

  const auth = {
    getUser: vi.fn().mockResolvedValue({ data: { user: { id: 'test-user-id' } }, error: null }),
    signOut: vi.fn().mockResolvedValue({ error: null }),
    onAuthStateChange: vi.fn().mockReturnValue({ data: { subscription: { unsubscribe: vi.fn() } } }),
  };

  return {
    from,
    storage,
    auth,
    functions: { invoke },
    ...overrides,
  };
}

export type MockSupabase = ReturnType<typeof createMockSupabase>;
