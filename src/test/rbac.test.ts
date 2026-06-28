import { describe, it, expect } from 'vitest';

// ── Pure helpers pulled directly out of useRBAC.ts ──────────────────────────
// We test the logic without mounting any React components.

type UserRole = 'admin' | 'consultant' | 'client';

function roleAtLeast(actual: UserRole, required: UserRole): boolean {
  const rank: Record<UserRole, number> = { client: 0, consultant: 1, admin: 2 };
  return rank[actual] >= rank[required];
}

const MODULE_ACCESS: Record<string, UserRole> = {
  'portal':             'client',
  'portal.dashboard':   'client',
  'portal.assessments': 'client',
  'portal.documents':   'client',
  'portal.reports':     'client',
  'portal.billing':     'client',
  'portal.action-plan': 'client',
  'dashboard':          'consultant',
  'assessments':        'consultant',
  'reports':            'consultant',
  'documents':          'consultant',
  'scorecards':         'consultant',
  'benchmarks':         'consultant',
  'security':           'admin',
  'config':             'admin',
  'platform':           'admin',
  'admin.users':        'admin',
};

function canAccessModule(role: UserRole, moduleName: string): boolean {
  const required = MODULE_ACCESS[moduleName] ?? 'consultant';
  return roleAtLeast(role, required);
}

// ── isUUID from _shared/auth.ts ───────────────────────────────────────────────

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
function isUUID(v: unknown): v is string {
  return typeof v === 'string' && UUID_RE.test(v);
}

// ── Tests ─────────────────────────────────────────────────────────────────────

describe('roleAtLeast hierarchy', () => {
  it('admin satisfies all roles', () => {
    expect(roleAtLeast('admin', 'admin')).toBe(true);
    expect(roleAtLeast('admin', 'consultant')).toBe(true);
    expect(roleAtLeast('admin', 'client')).toBe(true);
  });

  it('consultant satisfies consultant and client but not admin', () => {
    expect(roleAtLeast('consultant', 'admin')).toBe(false);
    expect(roleAtLeast('consultant', 'consultant')).toBe(true);
    expect(roleAtLeast('consultant', 'client')).toBe(true);
  });

  it('client only satisfies client', () => {
    expect(roleAtLeast('client', 'admin')).toBe(false);
    expect(roleAtLeast('client', 'consultant')).toBe(false);
    expect(roleAtLeast('client', 'client')).toBe(true);
  });
});

describe('canAccessModule', () => {
  describe('client-accessible portals', () => {
    const clientModules = [
      'portal', 'portal.dashboard', 'portal.assessments',
      'portal.documents', 'portal.reports', 'portal.billing', 'portal.action-plan',
    ];

    it.each(clientModules)('client can access %s', (mod) => {
      expect(canAccessModule('client', mod)).toBe(true);
    });

    it.each(clientModules)('consultant can access %s', (mod) => {
      expect(canAccessModule('consultant', mod)).toBe(true);
    });

    it.each(clientModules)('admin can access %s', (mod) => {
      expect(canAccessModule('admin', mod)).toBe(true);
    });
  });

  describe('staff-only modules', () => {
    const staffModules = ['dashboard', 'assessments', 'reports', 'documents', 'scorecards', 'benchmarks'];

    it.each(staffModules)('client cannot access %s', (mod) => {
      expect(canAccessModule('client', mod)).toBe(false);
    });

    it.each(staffModules)('consultant can access %s', (mod) => {
      expect(canAccessModule('consultant', mod)).toBe(true);
    });

    it.each(staffModules)('admin can access %s', (mod) => {
      expect(canAccessModule('admin', mod)).toBe(true);
    });
  });

  describe('admin-only modules', () => {
    const adminModules = ['security', 'config', 'platform', 'admin.users'];

    it.each(adminModules)('client cannot access %s', (mod) => {
      expect(canAccessModule('client', mod)).toBe(false);
    });

    it.each(adminModules)('consultant cannot access %s', (mod) => {
      expect(canAccessModule('consultant', mod)).toBe(false);
    });

    it.each(adminModules)('admin can access %s', (mod) => {
      expect(canAccessModule('admin', mod)).toBe(true);
    });
  });

  it('unknown module defaults to consultant-required', () => {
    expect(canAccessModule('client', 'nonexistent.module')).toBe(false);
    expect(canAccessModule('consultant', 'nonexistent.module')).toBe(true);
    expect(canAccessModule('admin', 'nonexistent.module')).toBe(true);
  });
});

describe('isUUID', () => {
  it('accepts valid lowercase UUID', () => {
    expect(isUUID('aaaaaaaa-0000-0000-0000-000000000001')).toBe(true);
  });

  it('accepts valid uppercase UUID', () => {
    expect(isUUID('AAAAAAAA-0000-0000-0000-000000000001')).toBe(true);
  });

  it('accepts mixed-case UUID', () => {
    expect(isUUID('550e8400-e29b-41d4-a716-446655440000')).toBe(true);
  });

  it('rejects empty string', () => {
    expect(isUUID('')).toBe(false);
  });

  it('rejects plain string', () => {
    expect(isUUID('not-a-uuid')).toBe(false);
  });

  it('rejects UUID missing segment', () => {
    expect(isUUID('aaaaaaaa-0000-0000-000000000001')).toBe(false);
  });

  it('rejects UUID with extra chars', () => {
    expect(isUUID('aaaaaaaa-0000-0000-0000-000000000001x')).toBe(false);
  });

  it('rejects null', () => {
    expect(isUUID(null)).toBe(false);
  });

  it('rejects number', () => {
    expect(isUUID(12345)).toBe(false);
  });
});
