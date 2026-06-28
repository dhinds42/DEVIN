import { describe, it, expect } from 'vitest';
import {
  validateUpload,
  isAllowedMimeType,
  safeExtensionFromMime,
  secureStoragePath,
  secureBenchmarkPath,
  FILE_SIZE_LIMITS,
} from '../lib/uploadSecurity';
import { makeFile, ORG_ID_A, USER_ID_A } from './fixtures';

describe('validateUpload', () => {
  describe('MIME type validation', () => {
    it('accepts application/pdf', () => {
      const file = makeFile('report.pdf', 'application/pdf');
      const result = validateUpload(file);
      expect(result.valid).toBe(true);
      expect(result.safeExtension).toBe('pdf');
    });

    it('accepts image/jpeg', () => {
      const file = makeFile('photo.jpg', 'image/jpeg');
      const result = validateUpload(file, 'image');
      expect(result.valid).toBe(true);
      expect(result.safeExtension).toBe('jpg');
    });

    it('accepts image/png', () => {
      const file = makeFile('logo.png', 'image/png');
      const result = validateUpload(file, 'image');
      expect(result.valid).toBe(true);
    });

    it('accepts text/csv', () => {
      const file = makeFile('data.csv', 'text/csv');
      const result = validateUpload(file, 'spreadsheet');
      expect(result.valid).toBe(true);
      expect(result.safeExtension).toBe('csv');
    });

    it('accepts application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', () => {
      const file = makeFile('data.xlsx', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      const result = validateUpload(file, 'spreadsheet');
      expect(result.valid).toBe(true);
    });

    it('rejects text/html', () => {
      const file = makeFile('malicious.html', 'text/html');
      const result = validateUpload(file);
      expect(result.valid).toBe(false);
      expect(result.error).toMatch(/not allowed/i);
    });

    it('rejects application/javascript', () => {
      const file = makeFile('evil.js', 'application/javascript');
      const result = validateUpload(file);
      expect(result.valid).toBe(false);
    });

    it('rejects image/svg+xml', () => {
      const file = makeFile('evil.svg', 'image/svg+xml');
      const result = validateUpload(file);
      expect(result.valid).toBe(false);
    });

    it('rejects application/x-executable', () => {
      const file = makeFile('evil.exe', 'application/x-executable');
      const result = validateUpload(file);
      expect(result.valid).toBe(false);
    });

    it('rejects application/zip', () => {
      const file = makeFile('archive.zip', 'application/zip');
      const result = validateUpload(file);
      expect(result.valid).toBe(false);
    });

    it('rejects empty MIME type', () => {
      const file = makeFile('noext', '');
      const result = validateUpload(file);
      expect(result.valid).toBe(false);
    });

    it('rejects unknown MIME type', () => {
      const file = makeFile('file.xyz', 'application/x-custom-unknown');
      const result = validateUpload(file);
      expect(result.valid).toBe(false);
    });
  });

  describe('file size limits', () => {
    it('accepts document at exactly 25 MB', () => {
      const file = makeFile('big.pdf', 'application/pdf', FILE_SIZE_LIMITS.document);
      const result = validateUpload(file, 'document');
      expect(result.valid).toBe(true);
    });

    it('rejects document over 25 MB', () => {
      const file = makeFile('huge.pdf', 'application/pdf', FILE_SIZE_LIMITS.document + 1);
      const result = validateUpload(file, 'document');
      expect(result.valid).toBe(false);
      expect(result.error).toMatch(/25 MB/);
    });

    it('accepts image at exactly 10 MB', () => {
      const file = makeFile('img.jpg', 'image/jpeg', FILE_SIZE_LIMITS.image);
      const result = validateUpload(file, 'image');
      expect(result.valid).toBe(true);
    });

    it('rejects image over 10 MB', () => {
      const file = makeFile('huge.jpg', 'image/jpeg', FILE_SIZE_LIMITS.image + 1);
      const result = validateUpload(file, 'image');
      expect(result.valid).toBe(false);
      expect(result.error).toMatch(/10 MB/);
    });

    it('accepts spreadsheet at exactly 15 MB', () => {
      const file = makeFile('data.csv', 'text/csv', FILE_SIZE_LIMITS.spreadsheet);
      const result = validateUpload(file, 'spreadsheet');
      expect(result.valid).toBe(true);
    });

    it('rejects spreadsheet over 15 MB', () => {
      const file = makeFile('data.csv', 'text/csv', FILE_SIZE_LIMITS.spreadsheet + 1);
      const result = validateUpload(file, 'spreadsheet');
      expect(result.valid).toBe(false);
    });

    it('accepts 1-byte file', () => {
      const file = makeFile('tiny.pdf', 'application/pdf', 1);
      expect(validateUpload(file).valid).toBe(true);
    });
  });
});

describe('isAllowedMimeType', () => {
  it('returns true for allowed types', () => {
    expect(isAllowedMimeType('application/pdf')).toBe(true);
    expect(isAllowedMimeType('image/jpeg')).toBe(true);
    expect(isAllowedMimeType('text/csv')).toBe(true);
  });

  it('returns false for disallowed types', () => {
    expect(isAllowedMimeType('text/html')).toBe(false);
    expect(isAllowedMimeType('application/zip')).toBe(false);
    expect(isAllowedMimeType('')).toBe(false);
    expect(isAllowedMimeType('image/svg+xml')).toBe(false);
  });
});

describe('safeExtensionFromMime', () => {
  it('returns correct extension for known types', () => {
    expect(safeExtensionFromMime('application/pdf')).toBe('pdf');
    expect(safeExtensionFromMime('image/jpeg')).toBe('jpg');
    expect(safeExtensionFromMime('text/csv')).toBe('csv');
  });

  it('returns bin for unknown types (safe fallback)', () => {
    expect(safeExtensionFromMime('application/x-unknown')).toBe('bin');
    expect(safeExtensionFromMime('')).toBe('bin');
  });

  it('never returns a dangerous extension', () => {
    const dangerous = ['exe', 'sh', 'bat', 'php', 'js', 'html', 'svg'];
    const testTypes = ['text/html', 'application/javascript', 'image/svg+xml'];
    for (const t of testTypes) {
      expect(dangerous).not.toContain(safeExtensionFromMime(t));
    }
  });
});

describe('secureStoragePath', () => {
  it('generates org-scoped UUID path', () => {
    const path = secureStoragePath(ORG_ID_A, USER_ID_A, 'application/pdf');
    const parts = path.split('/');
    expect(parts[0]).toBe(ORG_ID_A);
    expect(parts[1]).toBe(USER_ID_A);
    expect(parts[2]).toMatch(/^[0-9a-f-]{36}\.pdf$/);
  });

  it('uses MIME-derived extension, never the original filename', () => {
    const path = secureStoragePath(ORG_ID_A, USER_ID_A, 'image/jpeg');
    expect(path.endsWith('.jpg')).toBe(true);
    expect(path).not.toContain('evil');
    expect(path).not.toContain('..');
  });

  it('generates unique paths on repeated calls', () => {
    const p1 = secureStoragePath(ORG_ID_A, USER_ID_A, 'application/pdf');
    const p2 = secureStoragePath(ORG_ID_A, USER_ID_A, 'application/pdf');
    expect(p1).not.toBe(p2);
  });

  it('path never contains path traversal sequences', () => {
    const path = secureStoragePath(ORG_ID_A, USER_ID_A, 'application/pdf');
    expect(path).not.toContain('../');
    expect(path).not.toContain('..\\');
  });

  it('contains exactly 3 segments separated by /', () => {
    const path = secureStoragePath(ORG_ID_A, USER_ID_A, 'application/pdf');
    expect(path.split('/').length).toBe(3);
  });
});

describe('secureBenchmarkPath', () => {
  it('generates slug/year/uuid path', () => {
    const path = secureBenchmarkPath('My Source', 2024, 'application/pdf');
    const parts = path.split('/');
    expect(parts[0]).toBe('my-source');
    expect(parts[1]).toBe('2024');
    expect(parts[2]).toMatch(/^[0-9a-f-]{36}\.pdf$/);
  });

  it('sanitizes slug — strips special chars', () => {
    const path = secureBenchmarkPath('../../etc/passwd', 2024, 'application/pdf');
    expect(path).not.toContain('..');
    expect(path).not.toContain('/etc/');
  });

  it('truncates slug to 64 chars', () => {
    const longSlug = 'a'.repeat(200);
    const path = secureBenchmarkPath(longSlug, 2024, 'application/pdf');
    const slug = path.split('/')[0];
    expect(slug.length).toBeLessThanOrEqual(64);
  });

  it('uses MIME extension not user-supplied filename', () => {
    const path = secureBenchmarkPath('source', 2024, 'image/png');
    expect(path.endsWith('.png')).toBe(true);
  });
});
