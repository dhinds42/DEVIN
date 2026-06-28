import '@testing-library/jest-dom';
import { vi } from 'vitest';

// Stub Supabase env vars so src/lib/supabase.ts doesn't throw on import
vi.stubEnv('VITE_SUPABASE_URL', 'https://test.supabase.co');
vi.stubEnv('VITE_SUPABASE_ANON_KEY', 'test-anon-key');

// crypto.randomUUID is available in Node 18+, but ensure jsdom has it
if (typeof globalThis.crypto === 'undefined') {
  const { webcrypto } = await import('crypto');
   
  (globalThis as unknown as Record<string, unknown>).crypto = webcrypto;
}
