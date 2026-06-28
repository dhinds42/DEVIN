# Storage Security

## Overview

All file uploads in this application follow a layered security model: client-side validation → server-side path generation → Storage RLS enforcement → signed URL authorization.

## Storage Paths

Files are **never stored using user-provided filenames**. Every upload path is generated server-side using UUIDs to prevent path traversal, filename injection, and enumeration attacks.

### Format

| Bucket | Path format |
|---|---|
| `documents` | `{org_id}/{user_id}/{uuid}.{safe_ext}` |
| `benchmark-source-files` | `{source-slug}/{year}/{uuid}.{safe_ext}` |

- `{safe_ext}` is derived from the **MIME type** using a hardcoded allowlist (`src/lib/uploadSecurity.ts`), never from the user-provided filename.
- `{uuid}` is `crypto.randomUUID()` — unguessable, collision-free.
- `{org_id}` enforces tenant isolation at the storage layer.

## MIME Type Allowlist

Only the following MIME types are accepted. Any other type is rejected before upload:

| MIME | Extension |
|---|---|
| `application/pdf` | `pdf` |
| `application/msword` | `doc` |
| `application/vnd.openxmlformats-officedocument.wordprocessingml.document` | `docx` |
| `application/vnd.ms-excel` | `xls` |
| `application/vnd.openxmlformats-officedocument.spreadsheetml.sheet` | `xlsx` |
| `text/csv` | `csv` |
| `text/plain` | `txt` |
| `image/jpeg` | `jpg` |
| `image/png` | `png` |
| `image/gif` | `gif` |
| `image/webp` | `webp` |
| `application/json` | `json` |
| `application/xml` / `text/xml` | `xml` |

Blocked: executables, scripts, HTML, SVG, ZIP/archive types, and any unlisted type.

## File Size Limits

| Category | Limit |
|---|---|
| Documents (PDF, Word) | 25 MB |
| Images | 10 MB |
| Spreadsheets (CSV, Excel) | 15 MB |
| Reports | 25 MB |

Validation runs client-side (immediate UX feedback) **and** server-side via the upload hook before the Storage API call.

## Storage Bucket RLS Policies

### `documents` bucket

| Operation | Policy |
|---|---|
| SELECT | Authenticated users can only read files under their own `organization_id` path prefix |
| INSERT | Authenticated users can only upload under their own `organization_id` path prefix |
| DELETE | Authenticated users can only delete files under their own `organization_id` path prefix |

The org-scoped path check uses `(storage.foldername(name))[1]` matched against `profiles.organization_id` for the requesting user.

### Benchmark buckets (`benchmark-source-files`, `benchmark-archives`, `source-audit-files`, `rejected-imports`, `extracted-benchmark-data`)

| Operation | Policy |
|---|---|
| SELECT | Any authenticated user (benchmark data is internal reference, not PII) |
| INSERT | Staff/admin/consultant roles only |
| DELETE | Staff/admin/consultant roles only |

This prevents clients from uploading to the benchmark pipeline. All benchmark uploads go through the `document-extractor` or `extract-benchmark-file` edge functions which run under the service role.

## Signed URLs

- Expiry: **300 seconds (5 minutes)** for document downloads and previews
- URLs are generated only after verifying the requesting user's organization matches the document's `organization_id`
- Short expiry limits the window for URL sharing/leakage

## Orphan File Cleanup

If a storage upload succeeds but the subsequent database insert fails, the uploaded file is immediately deleted:

```typescript
if (dbErr) {
  await supabase.storage.from('documents').remove([path]);
  throw dbErr;
}
```

This prevents orphaned files accumulating in storage without metadata records.

## Shared Utility

All upload security logic is centralized in `src/lib/uploadSecurity.ts`:

- `validateUpload(file, category)` — validates MIME type and size, returns a typed result
- `secureStoragePath(orgId, userId, mimeType)` — generates `{org}/{user}/{uuid}.{ext}`
- `secureBenchmarkPath(slugSegment, year, mimeType)` — generates `{slug}/{year}/{uuid}.{ext}`
- `FILE_SIZE_LIMITS` — export for UI display
- `ALLOWED_ACCEPT_STRING` — browser `accept` attribute value
- `ALLOWED_TYPES_LABEL` — human-readable label for UI hints

## Upload Hooks

| Hook | Bucket | Auth | Size limit |
|---|---|---|---|
| `useDocuments` | `documents` | Org-scoped | 25 MB |
| `useClientPortal` | `documents` | Org-scoped | 25 MB |
| `useBenchmarkFileUploads` | `benchmark-source-files` | Staff-only | 25 MB (docs), 15 MB (spreadsheets) |
