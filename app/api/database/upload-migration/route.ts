import { requireSystemSuperUser, createPlatformAuditLog } from "@/lib/auth"
import { sql } from "@/lib/db"
import { isProduction } from "@/lib/env"
import { headers } from "next/headers"
import { NextRequest, NextResponse } from "next/server"
import { writeFile } from "fs/promises"
import { join } from "path"
import { existsSync } from "fs"

async function getRequestMetadata() {
  const headersList = await headers()
  const ipAddress = headersList.get("x-forwarded-for") || headersList.get("x-real-ip") || "unknown"
  const userAgent = headersList.get("user-agent") || "unknown"
  return { ipAddress, userAgent }
}

export async function POST(request: NextRequest) {
  try {
    const systemUser = await requireSystemSuperUser()
    const { ipAddress, userAgent } = await getRequestMetadata()

    const formData = await request.formData()
    const file = formData.get("file") as File
    const runAfterUpload = formData.get("runAfterUpload") === "true"

    if (!file) {
      return NextResponse.json(
        { error: "No file provided" },
        { status: 400 }
      )
    }

    // Validate file type - must be .sql
    if (!file.name.endsWith(".sql")) {
      return NextResponse.json(
        { error: "Invalid file type. Only .sql files are allowed." },
        { status: 400 }
      )
    }

    // Validate file size (max 5MB)
    const maxSize = 5 * 1024 * 1024
    if (file.size > maxSize) {
      return NextResponse.json(
        { error: `File size exceeds maximum allowed size (5MB)` },
        { status: 400 }
      )
    }

    // Read file content
    const fileContent = await file.text()

    if (!fileContent.trim()) {
      return NextResponse.json(
        { error: "Migration file is empty" },
        { status: 400 }
      )
    }

    // Get filename and ensure it's safe
    const originalFilename = file.name
    const sanitizedFilename = originalFilename.replace(/[^a-zA-Z0-9._-]/g, "_")

    // Extract version and description from filename if it follows the pattern: 001_description.sql
    let version: number | null = null
    let description: string | null = null
    const versionMatch = sanitizedFilename.match(/^(\d+)_(.+)\.sql$/)
    if (versionMatch) {
      version = parseInt(versionMatch[1], 10)
      description = versionMatch[2].replace(/_/g, " ")
    }

    // Check if migration already exists in database
    const existing = await sql`
      SELECT id FROM database_migrations WHERE filename = ${sanitizedFilename} LIMIT 1
    ` as Array<{ id: number }>

    if (existing.length > 0) {
      return NextResponse.json(
        { error: `Migration file ${sanitizedFilename} already exists. Please use a different filename.` },
        { status: 400 }
      )
    }

    // Store migration in database
    await sql`
      INSERT INTO database_migrations (
        filename,
        original_filename,
        content,
        version,
        description,
        file_size,
        uploaded_by
      ) VALUES (
        ${sanitizedFilename},
        ${originalFilename},
        ${fileContent},
        ${version},
        ${description},
        ${file.size},
        ${systemUser.id}
      )
    `

    // Also try to save to filesystem for local development (optional, will fail gracefully in production)
    try {
      const scriptsDir = join(process.cwd(), "scripts")
      // Check if scripts directory exists
      if (existsSync(scriptsDir)) {
        const filePath = join(scriptsDir, sanitizedFilename)
        if (!existsSync(filePath)) {
          await writeFile(filePath, fileContent, "utf-8")
        }
      }
    } catch (fsError) {
      // Ignore filesystem errors (expected in serverless environments)
      console.log("[Database] Could not write to filesystem (expected in serverless):", fsError)
    }

    // Log audit event
    await createPlatformAuditLog(
      systemUser.id,
      "DB_MIGRATION_UPLOADED",
      "database",
      null,
      null,
      {
        filename: sanitizedFilename,
        original_filename: originalFilename,
        file_size: file.size,
        environment: isProduction() ? "production" : "development",
        run_after_upload: runAfterUpload,
      },
      ipAddress,
      userAgent,
    )

    let migrationResult = null

    // Run migration if requested
    if (runAfterUpload) {
      try {
        const { runMigration } = await import("@/app/actions/database")
        migrationResult = await runMigration(sanitizedFilename)
      } catch (error: any) {
        return NextResponse.json({
          success: true,
          message: `Migration file uploaded successfully, but execution failed: ${error.message}`,
          filename: sanitizedFilename,
          uploaded: true,
          executed: false,
          executionError: error.message,
        })
      }
    }

    return NextResponse.json({
      success: true,
      message: runAfterUpload && migrationResult
        ? `Migration file uploaded and executed successfully`
        : `Migration file uploaded successfully`,
      filename: sanitizedFilename,
      uploaded: true,
      executed: runAfterUpload && migrationResult ? true : false,
    })
  } catch (error: any) {
    console.error("[API] Error uploading migration:", error)
    return NextResponse.json(
      { error: error.message || "Failed to upload migration file" },
      { status: 500 }
    )
  }
}

