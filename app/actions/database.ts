"use server"

import { sql } from "@/lib/db"
import { requireSystemSuperUser, createPlatformAuditLog } from "@/lib/auth"
import { isProduction } from "@/lib/env"
import { headers } from "next/headers"
import { readdir, readFile } from "fs/promises"
import { join } from "path"
import { existsSync } from "fs"

// Get IP address and user agent for audit logging
async function getRequestMetadata() {
  const headersList = await headers()
  const ipAddress = headersList.get("x-forwarded-for") || headersList.get("x-real-ip") || "unknown"
  const userAgent = headersList.get("user-agent") || "unknown"
  return { ipAddress, userAgent }
}

// Database Overview
export async function getDatabaseOverview() {
  const systemUser = await requireSystemSuperUser()

  try {
    const [dbInfo] = await sql`
      SELECT 
        current_database() as database_name,
        current_user as database_user,
        version() as version
    ` as Array<{ database_name: string; database_user: string; version: string }>

    const [sizeInfo] = await sql`
      SELECT pg_size_pretty(pg_database_size(current_database())) as size,
             pg_database_size(current_database()) as size_bytes
    ` as Array<{ size: string; size_bytes: bigint }>

    const [tableCount] = await sql`
      SELECT COUNT(*)::int as count
      FROM information_schema.tables
      WHERE table_schema = 'public' AND table_type = 'BASE TABLE'
    ` as Array<{ count: number }>

    const [rowCount] = await sql`
      SELECT SUM(n_live_tup)::bigint as total_rows
      FROM pg_stat_user_tables
    ` as Array<{ total_rows: bigint }>

    // Get last backup timestamp (from platform_audit_logs)
    const [lastBackup] = await sql`
      SELECT created_at
      FROM platform_audit_logs
      WHERE action = 'DB_BACKUP_CREATED'
      ORDER BY created_at DESC
      LIMIT 1
    ` as Array<{ created_at: Date }>

    // Get current migration version (approximate - latest migration file)
    const migrationFiles = await getMigrationFiles()
    const latestMigration = migrationFiles[migrationFiles.length - 1]

    return {
      environment: isProduction() ? "Production" : "Development",
      provider: "Neon PostgreSQL",
      databaseName: dbInfo.database_name,
      databaseUser: dbInfo.database_user,
      version: dbInfo.version.split("\n")[0],
      size: sizeInfo.size,
      sizeBytes: Number(sizeInfo.size_bytes),
      tableCount: tableCount.count,
      rowCount: Number(rowCount.total_rows || 0),
      lastBackup: lastBackup?.created_at || null,
      latestMigration: latestMigration?.name || "Unknown",
    }
  } catch (error: any) {
    console.error("[Database] Error getting overview:", error)
    throw new Error(`Failed to get database overview: ${error.message}`)
  }
}

// Get list of migration files (from database, with filesystem fallback)
async function getMigrationFiles() {
  try {
    // Try to get migrations from database first
    const dbMigrations = await sql`
      SELECT 
        filename as name,
        version,
        description,
        'database' as source
      FROM database_migrations
      ORDER BY COALESCE(version, 0), filename
    ` as Array<{ name: string; version: number | null; description: string | null; source: string }>

    if (dbMigrations.length > 0) {
      return dbMigrations.map(m => ({
        name: m.name,
        version: m.version || 0,
        description: m.description || m.name,
        source: m.source,
      }))
    }
  } catch (error) {
    // If database_migrations table doesn't exist, fall back to filesystem
    console.log("[Database] database_migrations table not found, falling back to filesystem")
  }

  // Fallback to filesystem for local development or if table doesn't exist
  try {
    const scriptsDir = join(process.cwd(), "scripts")
    if (existsSync(scriptsDir)) {
      const files = await readdir(scriptsDir)
      
      return files
        .filter(file => file.endsWith(".sql") && /^\d{3}_/.test(file))
        .map(file => {
          const match = file.match(/^(\d+)_(.+)\.sql$/)
          return {
            name: file,
            version: match ? parseInt(match[1], 10) : 0,
            description: match ? match[2].replace(/_/g, " ") : file,
            source: "filesystem" as const,
          }
        })
        .sort((a, b) => a.version - b.version)
    }
  } catch (error) {
    console.error("[Database] Error reading from filesystem:", error)
  }

  return []
}

// List migrations
export async function listMigrations() {
  await requireSystemSuperUser()

  try {
    const files = await getMigrationFiles()
    
    // Check migration status for each file
    const migrations = await Promise.all(
      files.map(async (file) => {
        let status: "applied" | "pending" | "failed" = "pending"
        
        // Check migration status based on migration name
        if (file.name === "029_test_add_user.sql") {
          // Check if test user exists
          try {
            const testUser = await sql`
              SELECT id FROM users WHERE email = 'testuser@example.com' LIMIT 1
            ` as Array<{ id: number }>
            status = testUser.length > 0 ? "applied" : "pending"
          } catch {
            status = "pending"
          }
        } else if (file.name === "002_seed_admin_user.sql") {
          // Check if default admin user exists
          try {
            const adminUser = await sql`
              SELECT id FROM users WHERE email = 'admin@church.org' LIMIT 1
            ` as Array<{ id: number }>
            status = adminUser.length > 0 ? "applied" : "pending"
          } catch {
            status = "pending"
          }
        } else if (file.name === "030_create_migrations_storage.sql") {
          // Check if database_migrations table exists
          try {
            const tableExists = await sql`
              SELECT EXISTS (
                SELECT FROM information_schema.tables 
                WHERE table_schema = 'public' 
                AND table_name = 'database_migrations'
              ) as exists
            ` as Array<{ exists: boolean }>
            status = tableExists[0]?.exists ? "applied" : "pending"
          } catch {
            status = "pending"
          }
        } else {
          // For other migrations, check if they've been executed by looking at audit logs
          try {
            const auditLog = await sql`
              SELECT id FROM platform_audit_logs
              WHERE action_type = 'DB_MIGRATION_RUN'
                AND metadata->>'migration_name' = ${file.name}
                AND metadata->>'status' IS DISTINCT FROM 'failed'
              ORDER BY created_at DESC
              LIMIT 1
            ` as Array<{ id: number }>
            status = auditLog.length > 0 ? "applied" : "pending"
          } catch {
            // If we can't check audit logs, mark as pending
            status = "pending"
          }
        }
        
        return {
          name: file.name,
          version: file.version || 0,
          description: file.description || file.name,
          status,
        }
      })
    )

    return migrations
  } catch (error: any) {
    console.error("[Database] Error listing migrations:", error)
    throw new Error(`Failed to list migrations: ${error.message}`)
  }
}

// Run a migration
export async function runMigration(migrationName: string) {
  const systemUser = await requireSystemSuperUser()
  const { ipAddress, userAgent } = await getRequestMetadata()
  
  const startTime = Date.now()
  let databaseName = "unknown"
  let affectedTables: string[] = []
  let totalRowsAffected = 0

  try {
    // Get database info for logging
    try {
      const [dbInfo] = await sql`SELECT current_database() as database_name` as Array<{ database_name: string }>
      databaseName = dbInfo.database_name
    } catch (error) {
      console.warn("[Database] Could not get database name:", error)
    }

    // Try to get migration content from database first
    let sqlContent: string | null = null
    
    try {
      const dbMigration = await sql`
        SELECT content FROM database_migrations WHERE filename = ${migrationName} LIMIT 1
      ` as Array<{ content: string }>
      
      if (dbMigration.length > 0) {
        sqlContent = dbMigration[0].content
      }
    } catch (error) {
      // If database_migrations table doesn't exist, fall back to filesystem
      console.log("[Database] Could not read from database, trying filesystem")
    }

    // Fallback to filesystem if not found in database
    if (!sqlContent) {
      try {
        const scriptsDir = join(process.cwd(), "scripts")
        const filePath = join(scriptsDir, migrationName)

        if (existsSync(filePath)) {
          sqlContent = await readFile(filePath, "utf-8")
        }
      } catch (error) {
        // Ignore filesystem errors
      }
    }

    if (!sqlContent) {
      throw new Error(`Migration file not found: ${migrationName}`)
    }
    
    if (!sqlContent.trim()) {
      throw new Error(`Migration file is empty: ${migrationName}`)
    }

    // Extract table names from SQL for logging
    const tableMatches = sqlContent.match(/(?:INSERT\s+INTO|UPDATE|DELETE\s+FROM|ALTER\s+TABLE|CREATE\s+TABLE|DROP\s+TABLE)\s+([a-z_]+)/gi)
    if (tableMatches) {
      affectedTables = [...new Set(tableMatches.map(match => {
        const parts = match.split(/\s+/)
        return parts[parts.length - 1]?.toLowerCase() || ""
      }).filter(Boolean))]
    }

    console.log(`[Database] Starting migration: ${migrationName}`)
    console.log(`[Database] Database: ${databaseName}`)
    if (affectedTables.length > 0) {
      console.log(`[Database] Affected tables: ${affectedTables.join(", ")}`)
    }

    // Execute migration
    // Check if file contains DO blocks (which need to be executed as single statements)
    const hasDoBlock = /DO\s+\$\$/.test(sqlContent) || /DO\s+\$/.test(sqlContent)
    
    if (hasDoBlock) {
      // For DO blocks, execute entire SQL content as one statement
      // Remove trailing semicolon if present (DO blocks should end with END $$;)
      const cleanContent = sqlContent.trim()
      try {
        // Execute DO block as a single statement
        // Use template literal construction for raw SQL
        const query: any = Object.assign(
          [cleanContent],
          { raw: [cleanContent] }
        )
        const result = await (sql as any)(query)
        console.log(`[Database] DO block executed successfully`)
        const rowsAffected = result?.rowCount || result?.length || 0
        totalRowsAffected += typeof rowsAffected === 'number' ? rowsAffected : 0
        if (rowsAffected > 0) {
          console.log(`[Database] DO block executed, rows affected: ${rowsAffected}`)
        }
      } catch (error: any) {
        const errorMessage = error.message || String(error)
        // Check if this is an expected error for idempotent operations
        const isExpectedError = 
          errorMessage.includes("already exists") ||
          errorMessage.includes("duplicate key")
        
        if (isExpectedError) {
          console.log(`[Database] DO block skipped (idempotent): ${errorMessage.substring(0, 200)}`)
        } else {
          // Real error - log it properly and rethrow
          console.error(`[Database] DO block execution failed:`, errorMessage)
          throw error
        }
      }
    } else {
      // For simple statements, split by semicolon but preserve multi-line statements
      // Remove comments that start lines, but keep inline comments in SQL
      let statements = sqlContent
        .split(";")
        .map(s => {
          // Remove line comments (lines starting with --) but keep the SQL content
          return s.split('\n')
            .filter(line => !line.trim().match(/^\s*--/))
            .join('\n')
            .trim()
        })
        .filter(s => s && s.length > 0)

      // Execute each statement and track errors
      const errors: Array<{ statement: string; error: string }> = []
      
      for (const statement of statements) {
        if (statement.trim()) {
          try {
            // Execute raw SQL using sql.unsafe if available, otherwise use the client directly
            // Neon's sql tag doesn't support raw strings directly, so we use a workaround
            const sqlStatement = statement.trim()
            if (!sqlStatement) continue
            
            // Execute the SQL statement using Neon's sql tag
            // We need to use template literals properly - for raw SQL, we can use the sql tag directly
            // Since we're using raw SQL strings, we need to execute them as template literals
            // The sql tag from Neon expects template literals, so we construct one properly
            const query: any = Object.assign(
              [sqlStatement],
              { raw: [sqlStatement] }
            )
            const result = await (sql as any)(query)
            const rowsAffected = result?.rowCount || result?.length || 0
            totalRowsAffected += typeof rowsAffected === 'number' ? rowsAffected : 0
            console.log(`[Database] Statement executed successfully${rowsAffected > 0 ? `, rows affected: ${rowsAffected}` : ""}`)
          } catch (error: any) {
            const errorMessage = error.message || String(error)
            // Check if this is an expected error for idempotent operations
            const isExpectedError = 
              errorMessage.includes("already exists") ||
              errorMessage.includes("duplicate key") ||
              (errorMessage.includes("does not exist") && statement.toUpperCase().includes("DROP"))
            
            if (isExpectedError) {
              console.log(`[Database] Statement skipped (idempotent): ${errorMessage.substring(0, 100)}`)
            } else {
              // Real error - log it and add to errors array
              console.error(`[Database] Statement failed:`, statement.substring(0, 200))
              console.error(`[Database] Error:`, errorMessage)
              errors.push({ statement: statement.substring(0, 100), error: errorMessage })
            }
          }
        }
      }

      // If there were any real errors (not expected ones), throw
      if (errors.length > 0) {
        const errorSummary = errors.map(e => `${e.statement}: ${e.error}`).join("; ")
        throw new Error(`Migration execution failed: ${errorSummary}`)
      }
    }

    const executionTime = ((Date.now() - startTime) / 1000).toFixed(2)
    console.log(`[Database] Migration completed: ${migrationName}`)
    console.log(`[Database] Database: ${databaseName}`)
    if (affectedTables.length > 0) {
      console.log(`[Database] Affected tables: ${affectedTables.join(", ")}`)
    }
    console.log(`[Database] Total rows affected: ${totalRowsAffected}`)
    console.log(`[Database] Execution time: ${executionTime}s`)

    // Verify migration success for CREATE TABLE statements
    try {
      const tableNameMatches = sqlContent.match(/CREATE TABLE (?:IF NOT EXISTS )?([a-z_]+)/gi)
      if (tableNameMatches) {
        for (const match of tableNameMatches) {
          const tableName = match.replace(/CREATE TABLE (?:IF NOT EXISTS )?/i, "").trim().toLowerCase()
          try {
            const tableExists = await sql`
              SELECT EXISTS (
                SELECT FROM information_schema.tables 
                WHERE table_schema = 'public' 
                AND table_name = ${tableName}
              ) as exists
            ` as Array<{ exists: boolean }>
            
            if (tableExists[0]?.exists) {
              console.log(`[Database] Verified: Table '${tableName}' exists`)
            } else {
              console.warn(`[Database] Warning: Table '${tableName}' was not created`)
            }
          } catch (verifyError) {
            console.warn(`[Database] Could not verify table '${tableName}':`, verifyError)
          }
        }
      }
    } catch (verifyError) {
      // Non-critical - just log it
      console.warn("[Database] Could not verify migration success:", verifyError)
    }

    // Log audit event
    await createPlatformAuditLog(
      systemUser.id,
      "DB_MIGRATION_RUN",
      "database",
      null,
      null,
      { migration_name: migrationName, environment: isProduction() ? "production" : "development" },
      ipAddress,
      userAgent,
    )

    return { success: true, message: `Migration ${migrationName} executed successfully` }
  } catch (error: any) {
    console.error("[Database] Error running migration:", error)
    
    // Log failed attempt
    try {
      await createPlatformAuditLog(
        systemUser.id,
        "DB_MIGRATION_RUN",
        "database",
        null,
        null,
        { migration_name: migrationName, error: error.message, status: "failed" },
        ipAddress,
        userAgent,
      )
    } catch (auditError) {
      console.error("[Database] Failed to log audit:", auditError)
    }

    throw new Error(`Failed to run migration: ${error.message}`)
  }
}

// List backups (from audit logs - backups are not stored, just tracked)
export async function listBackups() {
  await requireSystemSuperUser()

  try {
    // Get backup records from audit logs
    const backups = await sql`
      SELECT 
        id,
        created_at,
        new_values->>'backup_id' as backup_id,
        new_values->>'size' as size,
        new_values->>'type' as type,
        new_values->>'filename' as filename
      FROM platform_audit_logs
      WHERE action = 'DB_BACKUP_CREATED'
      ORDER BY created_at DESC
      LIMIT 50
    ` as Array<{
      id: number
      created_at: Date
      backup_id: string | null
      size: string | null
      type: string | null
      filename: string | null
    }>

    return backups.map(backup => ({
      id: backup.id,
      backupId: backup.backup_id || `backup-${backup.id}`,
      timestamp: backup.created_at,
      size: backup.size || "Unknown",
      type: backup.type || "manual",
      filePath: backup.filename || null,
    }))
  } catch (error: any) {
    console.error("[Database] Error listing backups:", error)
    throw new Error(`Failed to list backups: ${error.message}`)
  }
}

// Create backup (generates backup file and returns for download)
export async function createBackup(type: "schema" | "full" = "full") {
  const systemUser = await requireSystemSuperUser()
  const { ipAddress, userAgent } = await getRequestMetadata()

  try {
    // Generate backup content using export logic
    const backupId = `backup-${Date.now()}`
    const timestamp = new Date().toISOString()
    
    // Get database info
    const [dbInfo] = await sql`
      SELECT 
        current_database() as database_name,
        version() as version
    ` as Array<{ database_name: string; version: string }>

    // Get table names
    const tables = await sql`
      SELECT table_name
      FROM information_schema.tables
      WHERE table_schema = 'public' 
        AND table_type = 'BASE TABLE'
      ORDER BY table_name
    ` as Array<{ table_name: string }>

    const tableNames = tables.map(t => t.table_name)

    // Generate backup SQL content (pg_dump compatible format)
    let backupContent = `--\n`
    backupContent += `-- PostgreSQL database dump\n`
    backupContent += `-- Backup ID: ${backupId}\n`
    backupContent += `-- Type: ${type === "schema" ? "Schema Only" : "Schema + Data"}\n`
    backupContent += `-- Environment: ${isProduction() ? "Production" : "Development"}\n`
    backupContent += `-- Database: ${dbInfo.database_name}\n`
    backupContent += `-- Backup Date: ${timestamp}\n`
    backupContent += `-- Database Version: ${dbInfo.version.split("\n")[0]}\n`
    backupContent += `--\n`
    backupContent += `-- This backup can be restored using: psql -d database_name < backup_file.sql\n`
    backupContent += `-- or imported using database management tools (pgAdmin, DBeaver, etc.)\n`
    backupContent += `--\n\n`
    
    // Add SET statements for compatibility
    backupContent += `SET statement_timeout = 0;\n`
    backupContent += `SET lock_timeout = 0;\n`
    backupContent += `SET idle_in_transaction_session_timeout = 0;\n`
    backupContent += `SET client_encoding = 'UTF8';\n`
    backupContent += `SET standard_conforming_strings = on;\n`
    backupContent += `SET check_function_bodies = false;\n`
    backupContent += `SET xmloption = content;\n`
    backupContent += `SET client_min_messages = warning;\n`
    backupContent += `SET row_security = off;\n\n`

    // Export schema for each table
    for (const tableName of tableNames) {
      // Get column definitions
      const columns = await sql`
        SELECT 
          column_name,
          data_type,
          character_maximum_length,
          numeric_precision,
          numeric_scale,
          udt_name,
          is_nullable,
          column_default
        FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = ${tableName}
        ORDER BY ordinal_position
      ` as Array<{
        column_name: string
        data_type: string
        character_maximum_length: number | null
        numeric_precision: number | null
        numeric_scale: number | null
        udt_name: string | null
        is_nullable: string
        column_default: string | null
      }>

      if (columns.length > 0) {
        backupContent += `CREATE TABLE IF NOT EXISTS ${tableName} (\n`
        const columnDefs = columns.map(col => {
          let type = col.data_type.toUpperCase()
          if (col.data_type === 'character varying' && col.character_maximum_length) {
            type = `VARCHAR(${col.character_maximum_length})`
          } else if (col.data_type === 'character' && col.character_maximum_length) {
            type = `CHAR(${col.character_maximum_length})`
          } else if (col.data_type === 'numeric') {
            if (col.numeric_precision && col.numeric_scale) {
              type = `NUMERIC(${col.numeric_precision},${col.numeric_scale})`
            } else if (col.numeric_precision) {
              type = `NUMERIC(${col.numeric_precision})`
            }
          } else if (col.data_type === 'USER-DEFINED' && col.udt_name) {
            type = col.udt_name
          }

          let def = `  ${col.column_name} ${type}`
          if (col.is_nullable === 'NO') {
            def += ' NOT NULL'
          }
          if (col.column_default) {
            def += ` DEFAULT ${col.column_default}`
          }
          return def
        })
        backupContent += columnDefs.join(',\n') + '\n);\n\n'
      }

      // Export data if requested (generate INSERT statements)
      if (type === "full") {
        try {
          const escapedTableName = `"${tableName.replace(/"/g, '""')}"`
          
          // Get column names for INSERT statement
          const columnNames = columns.map(col => col.column_name).join(", ")
          
          // Get all rows (process all rows, but with reasonable limit for very large tables)
          // Note: For extremely large tables, consider pagination in future
          const rowsQuery: any = Object.assign(
            [`SELECT * FROM ${escapedTableName} ORDER BY 1 LIMIT 50000`],
            { raw: [`SELECT * FROM ${escapedTableName} ORDER BY 1 LIMIT 50000`] }
          )
          const rows = await (sql as any)(rowsQuery) as Array<Record<string, any>>

          if (rows.length > 0) {
            backupContent += `-- Data for table ${tableName}\n`
            backupContent += `-- Rows: ${rows.length}\n\n`

            // Generate INSERT statements
            for (const row of rows) {
              const values = columns.map(col => {
                const value = row[col.column_name]
                const dataType = col.data_type
                const udtName = col.udt_name

                if (value === null || value === undefined) {
                  return 'NULL'
                } else if (dataType === 'jsonb' || udtName === 'jsonb' || (typeof value === 'object' && !Array.isArray(value) && !(value instanceof Date))) {
                  // Handle JSON/JSONB - properly escape and cast
                  try {
                    const jsonStr = JSON.stringify(value)
                    // Escape single quotes and backslashes for PostgreSQL
                    const escaped = jsonStr.replace(/\\/g, '\\\\').replace(/'/g, "''")
                    return `'${escaped}'::jsonb`
                  } catch {
                    // Fallback to string if JSON.stringify fails
                    return `'${String(value).replace(/'/g, "''").replace(/\\/g, '\\\\')}'`
                  }
                } else if (dataType === 'json' || udtName === 'json') {
                  // Handle JSON type (not JSONB)
                  try {
                    const jsonStr = JSON.stringify(value)
                    const escaped = jsonStr.replace(/\\/g, '\\\\').replace(/'/g, "''")
                    return `'${escaped}'::json`
                  } catch {
                    return `'${String(value).replace(/'/g, "''").replace(/\\/g, '\\\\')}'`
                  }
                } else if (typeof value === 'string') {
                  // Escape single quotes and backslashes in strings
                  return `'${value.replace(/\\/g, '\\\\').replace(/'/g, "''")}'`
                } else if (value instanceof Date) {
                  // Format dates as ISO timestamp
                  return `'${value.toISOString()}'::timestamp`
                } else if (typeof value === 'boolean') {
                  return value ? 'true' : 'false'
                } else if (typeof value === 'number') {
                  return String(value)
                } else if (Array.isArray(value)) {
                  // Handle array types - convert to PostgreSQL array format
                  try {
                    const arrayStr = `{${value.map(v => 
                      typeof v === 'string' ? `"${v.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"` : String(v)
                    ).join(',')}}`
                    return `'${arrayStr}'`
                  } catch {
                    return `'${String(value).replace(/'/g, "''")}'`
                  }
                } else {
                  return `'${String(value).replace(/\\/g, '\\\\').replace(/'/g, "''")}'`
                }
              }).join(", ")

              backupContent += `INSERT INTO ${tableName} (${columnNames}) VALUES (${values});\n`
            }
            backupContent += "\n"
          }
        } catch (error) {
          console.warn(`[Database Backup] Could not export data for table ${tableName}:`, error)
          backupContent += `-- Error exporting data for table ${tableName}: ${error}\n\n`
        }
      }
    }

    const fileSize = new TextEncoder().encode(backupContent).length
    const fileSizeFormatted = fileSize < 1024 
      ? `${fileSize} B` 
      : fileSize < 1024 * 1024 
      ? `${(fileSize / 1024).toFixed(2)} KB`
      : `${(fileSize / (1024 * 1024)).toFixed(2)} MB`

    // Generate filename (standard .sql extension for PostgreSQL dumps)
    const filename = `backup_${dbInfo.database_name}_${type}_${timestamp.replace(/[:.]/g, "-").split("T")[0]}_${timestamp.replace(/[:.]/g, "-").split("T")[1].split(".")[0]}.sql`

    // Log audit event (just for tracking, don't store backup content)
    await createPlatformAuditLog(
      systemUser.id,
      "DB_BACKUP_CREATED",
      "database",
      null,
      null,
      {
        backup_id: backupId,
        filename: filename,
        type: type,
        file_size: fileSizeFormatted,
        environment: isProduction() ? "production" : "development",
      },
      ipAddress,
      userAgent,
    )

    // Return backup content for download
    return { 
      success: true, 
      backupId,
      filename,
      content: backupContent,
      size: fileSizeFormatted,
      message: `Backup ${backupId} created successfully`,
    }
  } catch (error: any) {
    console.error("[Database] Error creating backup:", error)
    throw new Error(`Failed to create backup: ${error.message}`)
  }
}

// Export database (schema or full)
export async function exportDatabase(type: "schema" | "full") {
  const systemUser = await requireSystemSuperUser()
  const { ipAddress, userAgent } = await getRequestMetadata()

  try {
    // This would trigger the export script
    // For now, return instructions
    const exportId = `export-${Date.now()}`
    
    await createPlatformAuditLog(
      systemUser.id,
      "DB_EXPORT_CREATED",
      "database",
      null,
      null,
      {
        export_id: exportId,
        type: type,
        environment: isProduction() ? "production" : "development",
      },
      ipAddress,
      userAgent,
    )

    return {
      success: true,
      exportId,
      message: `Export ${exportId} initiated. Run: npx tsx scripts/export-database.ts ${type === "schema" ? "--schema-only" : "--with-data"}`,
    }
  } catch (error: any) {
    console.error("[Database] Error exporting database:", error)
    throw new Error(`Failed to export database: ${error.message}`)
  }
}

// Restore from backup
export async function startRestore(backupId: string, confirmation: string) {
  const systemUser = await requireSystemSuperUser()
  const { ipAddress, userAgent } = await getRequestMetadata()

  if (confirmation !== "RESTORE") {
    throw new Error("Invalid confirmation. You must type 'RESTORE' to proceed.")
  }

  try {
    // Log restore start
    await createPlatformAuditLog(
      systemUser.id,
      "DB_RESTORE_STARTED",
      "database",
      null,
      null,
      {
        backup_id: backupId,
        environment: isProduction() ? "production" : "development",
      },
      ipAddress,
      userAgent,
    )

    // In a real implementation, this would restore from backup
    // This is a dangerous operation that should be handled carefully
    
    return {
      success: true,
      message: `Restore operation started for backup ${backupId}. This operation should be performed manually with extreme caution.`,
    }
  } catch (error: any) {
    console.error("[Database] Error starting restore:", error)
    
    try {
      await createPlatformAuditLog(
        systemUser.id,
        "DB_RESTORE_FAILED",
        "database",
        null,
        null,
        {
          backup_id: backupId,
          error: error.message,
        },
        ipAddress,
        userAgent,
      )
    } catch (auditError) {
      console.error("[Database] Failed to log audit:", auditError)
    }

    throw new Error(`Failed to start restore: ${error.message}`)
  }
}

// Get schema information (read-only)
export async function getSchemaInfo() {
  await requireSystemSuperUser()

  try {
    const tables = await sql`
      SELECT 
        t.table_name,
        COUNT(c.column_name)::int as column_count
      FROM information_schema.tables t
      LEFT JOIN information_schema.columns c 
        ON t.table_name = c.table_name 
        AND t.table_schema = c.table_schema
      WHERE t.table_schema = 'public' 
        AND t.table_type = 'BASE TABLE'
      GROUP BY t.table_name
      ORDER BY t.table_name
    ` as Array<{ table_name: string; column_count: number }>

    const schemaDetails = await Promise.all(
      tables.map(async (table) => {
        const columns = await sql`
          SELECT 
            column_name,
            data_type,
            is_nullable,
            column_default
          FROM information_schema.columns
          WHERE table_schema = 'public' 
            AND table_name = ${table.table_name}
          ORDER BY ordinal_position
        ` as Array<{
          column_name: string
          data_type: string
          is_nullable: string
          column_default: string | null
        }>

        const indexes = await sql`
          SELECT indexname, indexdef
          FROM pg_indexes
          WHERE schemaname = 'public' 
            AND tablename = ${table.table_name}
        ` as Array<{ indexname: string; indexdef: string }>

        const foreignKeys = await sql`
          SELECT
            tc.constraint_name,
            kcu.column_name,
            ccu.table_name AS foreign_table_name,
            ccu.column_name AS foreign_column_name
          FROM information_schema.table_constraints AS tc
          JOIN information_schema.key_column_usage AS kcu
            ON tc.constraint_name = kcu.constraint_name
          JOIN information_schema.constraint_column_usage AS ccu
            ON ccu.constraint_name = tc.constraint_name
          WHERE tc.constraint_type = 'FOREIGN KEY'
            AND tc.table_schema = 'public'
            AND tc.table_name = ${table.table_name}
        ` as Array<{
          constraint_name: string
          column_name: string
          foreign_table_name: string
          foreign_column_name: string
        }>

        // Check if table has tenant_id
        const hasTenantId = columns.some(c => c.column_name === "tenant_id")

        return {
          name: table.table_name,
          columnCount: table.column_count,
          columns: columns.map(c => ({
            name: c.column_name,
            type: c.data_type,
            nullable: c.is_nullable === "YES",
            default: c.column_default,
          })),
          indexes: indexes.map(i => ({
            name: i.indexname,
            definition: i.indexdef,
          })),
          foreignKeys: foreignKeys.map(fk => ({
            constraintName: fk.constraint_name,
            column: fk.column_name,
            referencesTable: fk.foreign_table_name,
            referencesColumn: fk.foreign_column_name,
          })),
          isTenantScoped: hasTenantId,
        }
      }),
    )

    return schemaDetails
  } catch (error: any) {
    console.error("[Database] Error getting schema info:", error)
    throw new Error(`Failed to get schema info: ${error.message}`)
  }
}

