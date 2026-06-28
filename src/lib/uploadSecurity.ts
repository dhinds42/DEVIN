// MIME type allowlist — keyed by MIME, value is the canonical safe extension
const ALLOWED_MIME_TYPES: Record<string, string> = {
  'application/pdf': 'pdf',
  'application/msword': 'doc',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'docx',
  'application/vnd.ms-excel': 'xls',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': 'xlsx',
  'text/csv': 'csv',
  'text/plain': 'txt',
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/gif': 'gif',
  'image/webp': 'webp',
  'application/json': 'json',
  'application/xml': 'xml',
  'text/xml': 'xml',
};

// File size limits in bytes per upload context
export const FILE_SIZE_LIMITS = {
  document: 25 * 1024 * 1024,   // 25 MB
  image: 10 * 1024 * 1024,      // 10 MB
  spreadsheet: 15 * 1024 * 1024, // 15 MB
  report: 25 * 1024 * 1024,     // 25 MB
} as const;

export type UploadCategory = keyof typeof FILE_SIZE_LIMITS;

export interface ValidationResult {
  valid: boolean;
  error?: string;
  safeExtension?: string;
}

export function validateUpload(file: File, category: UploadCategory = 'document'): ValidationResult {
  const safeExtension = ALLOWED_MIME_TYPES[file.type];
  if (!safeExtension) {
    return { valid: false, error: `File type "${file.type || 'unknown'}" is not allowed. Permitted types: PDF, Word, Excel, CSV, plain text, JPEG, PNG, GIF, WebP, JSON, XML.` };
  }

  const limit = FILE_SIZE_LIMITS[category];
  if (file.size > limit) {
    const limitMB = limit / (1024 * 1024);
    const fileMB = (file.size / (1024 * 1024)).toFixed(1);
    return { valid: false, error: `File is ${fileMB} MB. Maximum allowed for ${category} uploads is ${limitMB} MB.` };
  }

  return { valid: true, safeExtension };
}

export function isAllowedMimeType(mimeType: string): boolean {
  return mimeType in ALLOWED_MIME_TYPES;
}

export function safeExtensionFromMime(mimeType: string): string {
  return ALLOWED_MIME_TYPES[mimeType] ?? 'bin';
}

/** Generates a secure, org-scoped storage path. Never uses user-provided filenames. */
export function secureStoragePath(orgId: string, userId: string, mimeType: string): string {
  const ext = safeExtensionFromMime(mimeType);
  return `${orgId}/${userId}/${crypto.randomUUID()}.${ext}`;
}

/** Generates a secure storage path for benchmark uploads (staff-only, no orgId). */
export function secureBenchmarkPath(slugSegment: string, year: string | number, mimeType: string): string {
  const ext = safeExtensionFromMime(mimeType);
  const safeSlug = slugSegment.toLowerCase().replace(/[^a-z0-9-]/g, '-').slice(0, 64);
  return `${safeSlug}/${year}/${crypto.randomUUID()}.${ext}`;
}

export const ALLOWED_ACCEPT_STRING = Object.keys(ALLOWED_MIME_TYPES).join(',');

/** Human-readable summary of accepted file types for UI hints */
export const ALLOWED_TYPES_LABEL = 'PDF, Word, Excel, CSV, TXT, JPEG, PNG, GIF, WebP, JSON, XML';
