# Blob Storage Setup Guide

This document explains how to configure and use Vercel Blob Storage with tenant-scoping in ChurchMGT.

## Overview

The system uses Vercel Blob Storage for file uploads with a tenant-scoped folder structure:
```
blob/tenants/[tenant_name]/[category]/[timestamp]-[sanitized_filename]
```

**Note**: Tenant name is derived from `church_name` in `system_settings` table, sanitized for use in file paths.

## Environment Variables

Add the following to your `.env.local` file:

```env
# Vercel Blob Storage
BLOB_READ_WRITE_TOKEN=vercel_blob_rw_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
```

You can get your token from:
1. Vercel Dashboard → Your Project → Settings → Environment Variables
2. Or create a new Blob store in Vercel Dashboard → Storage → Create Blob Store

## Folder Structure

Files are organized by tenant and category:

- **Tenants**: `blob/tenants/[tenant_name]/`
  - Tenant name is automatically fetched from `church_name` in `system_settings` table
  - Falls back to `TENANT_NAME` environment variable or "churchmgt" if not set
  - Tenant name is sanitized (slugified) for safe use in file paths

- **Categories**:
  - `avatars/` - User profile pictures
  - `logos/` - Church logos
  - `documents/` - General documents
  - `receipts/` - Transaction receipts
  - `invoices/` - Invoice attachments

## Usage

### Upload a File

```typescript
import { uploadFile, getTenantName } from "@/lib/blob-storage"

const tenantName = await getTenantName()
const result = await uploadFile(file, tenantName, "avatars", "profile.jpg")
// Returns: { url: string, pathname: string }
```

**Note**: Filenames are automatically sanitized:
- Special characters removed
- Spaces converted to hyphens
- Unicode characters handled
- Length limited to 80 characters (plus extension)
- Timestamp prepended to ensure uniqueness

### Delete a File

```typescript
import { deleteFile } from "@/lib/blob-storage"

await deleteFile(blobUrl)
```

### Check if File Exists

```typescript
import { fileExists } from "@/lib/blob-storage"

const exists = await fileExists(blobUrl)
```

## API Endpoint

The system provides an upload API at `/api/upload`:

```typescript
const formData = new FormData()
formData.append("file", file)
formData.append("category", "avatars") // or "logos", "documents", etc.

const response = await fetch("/api/upload", {
  method: "POST",
  body: formData,
})

const result = await response.json()
// { success: true, url: string, pathname: string }
```

## File Validation

The upload API validates:
- **File types**: Based on category (images for avatars/logos, PDFs for documents)
- **File size**: 
  - Images: Max 5MB
  - Documents/Invoices: Max 10MB

## Database Migration

Run the migration to add avatar support to members table:

```sql
-- scripts/013_add_avatar_to_members.sql
ALTER TABLE members
ADD COLUMN IF NOT EXISTS avatar_url TEXT;
```

## Security

- All uploads require authentication (user must be logged in)
- Files are tenant-scoped to prevent cross-tenant access
- File types and sizes are validated
- Old files are automatically deleted when replaced

## Filename Sanitization

All filenames are automatically sanitized before storage:
- Converts to lowercase
- Removes special characters (keeps only alphanumeric and hyphens)
- Replaces spaces and underscores with hyphens
- Removes multiple consecutive hyphens
- Limits length to 80 characters (preserves extension)
- Prepends timestamp for uniqueness

Example: `My File (2024).jpg` → `my-file-2024-1234567890.jpg`

## Multi-Tenant Support

The system uses `church_name` from `system_settings` as the tenant identifier. For custom multi-tenant implementations, you can modify `getTenantName()` in `lib/blob-storage.ts` to fetch from a different source (e.g., organizations table).

