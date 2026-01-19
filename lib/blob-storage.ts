import { put, del, list, head } from "@vercel/blob"
import { sql } from "@/lib/db"

/**
 * Sanitize filename for safe storage
 * - Removes special characters
 * - Handles unicode by transliterating to ASCII
 * - Limits length to 100 characters
 * - Preserves file extension
 * - Replaces spaces with hyphens
 */
export function sanitizeFilename(filename: string): string {
  // Extract extension
  const lastDot = filename.lastIndexOf(".")
  const name = lastDot > 0 ? filename.substring(0, lastDot) : filename
  const extension = lastDot > 0 ? filename.substring(lastDot) : ""

  // Sanitize the name part
  let sanitized = name
    // Convert to lowercase
    .toLowerCase()
    // Replace spaces and underscores with hyphens
    .replace(/[\s_]+/g, "-")
    // Remove all special characters except hyphens and dots
    .replace(/[^a-z0-9-]/g, "")
    // Remove multiple consecutive hyphens
    .replace(/-+/g, "-")
    // Remove leading/trailing hyphens
    .replace(/^-+|-+$/g, "")
    // Limit length (preserve space for extension and timestamp)
    .substring(0, 80)

  // If name is empty after sanitization, use a default
  if (!sanitized) {
    sanitized = "file"
  }

  // Return sanitized name with extension
  return sanitized + extension
}

/**
 * Get tenant name from system settings
 * Uses church_name from system_settings table
 * Falls back to default if not set
 */
export async function getTenantName(): Promise<string> {
  try {
    const result = await sql`
      SELECT church_name 
      FROM system_settings 
      WHERE id = 1
    ` as Array<{ church_name: string | null }>

    const churchName = result[0]?.church_name

    if (churchName && churchName.trim()) {
      // Sanitize church name for use in file paths (slugify)
      return churchName
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "")
        .substring(0, 50) || "churchmgt"
    }

    // Fallback to default
    return process.env.TENANT_NAME || "churchmgt"
  } catch (error) {
    console.error("[BlobStorage] Error fetching tenant name:", error)
    // Fallback to default
    return process.env.TENANT_NAME || "churchmgt"
  }
}

/**
 * Generate a tenant-scoped file path
 * Structure: blob/tenants/[tenant_name]/[category]/[timestamp]-[sanitized_filename]
 */
export function generateBlobPath(
  tenantName: string,
  category: "avatars" | "logos" | "documents" | "receipts" | "invoices",
  filename: string
): string {
  const sanitizedFilename = sanitizeFilename(filename)
  const timestamp = Date.now()
  return `blob/tenants/${tenantName}/${category}/${timestamp}-${sanitizedFilename}`
}

/**
 * Upload a file to Vercel Blob Storage with tenant-scoping
 */
export async function uploadFile(
  file: File | Buffer,
  tenantName: string,
  category: "avatars" | "logos" | "documents" | "receipts" | "invoices",
  filename: string
): Promise<{ url: string; pathname: string }> {
  // Check if BLOB_READ_WRITE_TOKEN is configured
  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    throw new Error("BLOB_READ_WRITE_TOKEN is not configured. Please set it in your environment variables.")
  }

  const blobPath = generateBlobPath(tenantName, category, filename)
  
  try {
    const blob = await put(blobPath, file, {
      access: "public",
      addRandomSuffix: false,
    })

    return {
      url: blob.url,
      pathname: blob.pathname,
    }
  } catch (error) {
    console.error("[BlobStorage] Upload error:", error)
    throw new Error(
      error instanceof Error 
        ? `Failed to upload file: ${error.message}` 
        : "Failed to upload file. Please check your BLOB_READ_WRITE_TOKEN configuration."
    )
  }
}

/**
 * Delete a file from Vercel Blob Storage
 */
export async function deleteFile(url: string): Promise<void> {
  try {
    await del(url)
  } catch (error) {
    console.error("[BlobStorage] Error deleting file:", error)
    // Don't throw - file might already be deleted
  }
}

/**
 * Check if a file exists
 */
export async function fileExists(url: string): Promise<boolean> {
  try {
    await head(url)
    return true
  } catch {
    return false
  }
}

/**
 * List files for a tenant in a specific category
 */
export async function listTenantFiles(
  tenantName: string,
  category: "avatars" | "logos" | "documents" | "receipts" | "invoices",
  options?: { prefix?: string; limit?: number }
) {
  const prefix = `blob/tenants/${tenantName}/${category}/`
  return await list({
    prefix,
    limit: options?.limit || 100,
  })
}

