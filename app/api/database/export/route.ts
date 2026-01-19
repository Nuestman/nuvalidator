import { requireSystemSuperUser, createPlatformAuditLog } from "@/lib/auth"
import { sql } from "@/lib/db"
import { isProduction } from "@/lib/env"
import { headers } from "next/headers"
import { NextRequest, NextResponse } from "next/server"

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
    const body = await request.json()
    const { type } = body

    if (!type || (type !== "schema" && type !== "full")) {
      return NextResponse.json(
        { error: "Invalid export type. Must be 'schema' or 'full'" },
        { status: 400 }
      )
    }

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

    // Generate export SQL
    let exportContent = `-- ============================================================================\n`
    exportContent += `-- Database Export\n`
    exportContent += `-- ============================================================================\n`
    exportContent += `-- Export Type: ${type === "schema" ? "Schema Only" : "Schema + Data"}\n`
    exportContent += `-- Environment: ${isProduction() ? "Production" : "Development"}\n`
    exportContent += `-- Database: ${dbInfo.database_name}\n`
    exportContent += `-- Export Date: ${new Date().toISOString()}\n`
    exportContent += `-- Database Version: ${dbInfo.version.split("\n")[0]}\n`
    exportContent += `-- ============================================================================\n\n`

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
        exportContent += `CREATE TABLE IF NOT EXISTS ${tableName} (\n`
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
        exportContent += columnDefs.join(',\n') + '\n);\n\n'
      }

      // Export data if requested (simplified - just note the row count)
      if (type === "full") {
        try {
          const escapedTableName = `"${tableName.replace(/"/g, '""')}"`
          const countQuery: any = Object.assign(
            [`SELECT COUNT(*)::bigint as count FROM ${escapedTableName}`],
            { raw: [`SELECT COUNT(*)::bigint as count FROM ${escapedTableName}`] }
          )
          const rowCount = await (sql as any)(countQuery) as Array<{ count: bigint }>

          if (Number(rowCount[0]?.count || 0) > 0) {
            exportContent += `-- Data for table ${tableName}\n`
            exportContent += `-- Row count: ${rowCount[0]?.count}\n`
            exportContent += `-- Note: For full data export with INSERT statements, use the export-database.ts script\n`
            exportContent += `-- This export includes schema only. Run: npx tsx scripts/export-database.ts --with-data\n\n`
          }
        } catch (error) {
          // Skip if table doesn't exist or can't be read
          console.warn(`[Database Export] Could not export data for table ${tableName}:`, error)
        }
      }
    }

    const timestamp = new Date().toISOString().replace(/[:.]/g, "-").split("T")[0] + "_" + 
                      new Date().toISOString().replace(/[:.]/g, "-").split("T")[1].split(".")[0]
    const filename = `database_${type === "schema" ? "schema" : "full"}_${timestamp}.sql`

    // Log export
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
        filename: filename,
      },
      ipAddress,
      userAgent,
    )

    // Return file as download
    return new NextResponse(exportContent, {
      headers: {
        "Content-Type": "application/sql",
        "Content-Disposition": `attachment; filename="${filename}"`,
      },
    })
  } catch (error: any) {
    console.error("[API] Error exporting database:", error)
    return NextResponse.json(
      { error: error.message || "Failed to export database" },
      { status: 500 }
    )
  }
}

