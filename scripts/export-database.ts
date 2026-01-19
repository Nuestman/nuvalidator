/**
 * Database Export Script
 * 
 * This script exports database schema and/or data for backup purposes.
 * 
 * Usage:
 *   # Schema only
 *   npx tsx scripts/export-database.ts --schema-only
 * 
 *   # Schema + Data
 *   npx tsx scripts/export-database.ts --with-data
 * 
 *   # Output to specific file
 *   npx tsx scripts/export-database.ts --with-data --output backup.sql
 * 
 * This script:
 * 1. Connects to the database using DATABASE_URL
 * 2. Exports schema (tables, indexes, constraints, etc.)
 * 3. Optionally exports data
 * 4. Writes to a SQL file with timestamp
 * 5. Includes metadata comments
 */

import dotenv from "dotenv"
import { join } from "path"
import { writeFileSync } from "fs"
import { sql } from "../lib/db"
import { isProduction } from "../lib/env"

// Load environment variables
dotenv.config({ path: join(process.cwd(), ".env.local") })
dotenv.config({ path: join(process.cwd(), ".env") })

interface ExportOptions {
  schemaOnly: boolean
  output?: string
}

async function getDatabaseInfo() {
  const [dbInfo] = await sql`
    SELECT 
      current_database() as database_name,
      current_user as database_user,
      version() as version
  ` as Array<{ database_name: string; database_user: string; version: string }>

  const [sizeInfo] = await sql`
    SELECT pg_size_pretty(pg_database_size(current_database())) as size
  ` as Array<{ size: string }>

  const tableCount = await sql`
    SELECT COUNT(*)::int as count
    FROM information_schema.tables
    WHERE table_schema = 'public' AND table_type = 'BASE TABLE'
  ` as Array<{ count: number }>

  return {
    name: dbInfo.database_name,
    user: dbInfo.database_user,
    version: dbInfo.version,
    size: sizeInfo.size,
    tableCount: tableCount[0]?.count || 0,
  }
}

async function getTableNames(): Promise<string[]> {
  const tables = await sql`
    SELECT table_name
    FROM information_schema.tables
    WHERE table_schema = 'public' 
      AND table_type = 'BASE TABLE'
    ORDER BY table_name
  ` as Array<{ table_name: string }>

  return tables.map(t => t.table_name)
}

async function exportSchema(tableNames: string[]): Promise<string> {
  let schema = ""
  
  // Export table definitions
  for (const tableName of tableNames) {
    // Get CREATE TABLE statement
    const createTable = await sql`
      SELECT 
        'CREATE TABLE IF NOT EXISTS ' || quote_ident(table_name) || ' (\n' ||
        string_agg(
          '  ' || quote_ident(column_name) || ' ' || 
          CASE 
            WHEN data_type = 'character varying' THEN 'VARCHAR(' || character_maximum_length || ')'
            WHEN data_type = 'character' THEN 'CHAR(' || character_maximum_length || ')'
            WHEN data_type = 'numeric' THEN 'NUMERIC(' || numeric_precision || ',' || numeric_scale || ')'
            WHEN data_type = 'USER-DEFINED' THEN udt_name
            ELSE upper(data_type)
          END ||
          CASE WHEN is_nullable = 'NO' THEN ' NOT NULL' ELSE '' END ||
          CASE 
            WHEN column_default IS NOT NULL THEN ' DEFAULT ' || column_default
            ELSE ''
          END,
          ',\n'
        ) || '\n);'
      FROM information_schema.columns
      WHERE table_schema = 'public' AND table_name = ${tableName}
      GROUP BY table_name
    ` as Array<{ create_table: string }>

    if (createTable[0]) {
      schema += createTable[0].create_table + "\n\n"
    }

    // Get primary keys
    const primaryKeys = await sql`
      SELECT 
        'ALTER TABLE ' || quote_ident(table_name) || 
        ' ADD PRIMARY KEY (' || string_agg(quote_ident(column_name), ', ') || ');'
      FROM information_schema.table_constraints tc
      JOIN information_schema.key_column_usage kcu 
        ON tc.constraint_name = kcu.constraint_name
      WHERE tc.table_schema = 'public' 
        AND tc.table_name = ${tableName}
        AND tc.constraint_type = 'PRIMARY KEY'
      GROUP BY table_name
    ` as Array<{ alter_table: string }>

    if (primaryKeys[0]) {
      schema += primaryKeys[0].alter_table + "\n\n"
    }

    // Get foreign keys
    const foreignKeys = await sql`
      SELECT 
        'ALTER TABLE ' || quote_ident(tc.table_name) ||
        ' ADD CONSTRAINT ' || quote_ident(tc.constraint_name) ||
        ' FOREIGN KEY (' || string_agg(quote_ident(kcu.column_name), ', ') || ')' ||
        ' REFERENCES ' || quote_ident(ccu.table_name) ||
        ' (' || string_agg(quote_ident(ccu.column_name), ', ') || ');'
      FROM information_schema.table_constraints tc
      JOIN information_schema.key_column_usage kcu 
        ON tc.constraint_name = kcu.constraint_name
      JOIN information_schema.constraint_column_usage ccu 
        ON ccu.constraint_name = tc.constraint_name
      WHERE tc.table_schema = 'public' 
        AND tc.table_name = ${tableName}
        AND tc.constraint_type = 'FOREIGN KEY'
      GROUP BY tc.table_name, tc.constraint_name, ccu.table_name
    ` as Array<{ alter_table: string }>

    for (const fk of foreignKeys) {
      schema += fk.alter_table + "\n\n"
    }

    // Get indexes
    const indexes = await sql`
      SELECT indexdef || ';'
      FROM pg_indexes
      WHERE schemaname = 'public' AND tablename = ${tableName}
      AND indexname NOT LIKE '%_pkey'
    ` as Array<{ indexdef: string }>

    for (const idx of indexes) {
      schema += idx.indexdef + "\n\n"
    }
  }

  return schema
}

async function exportData(tableNames: string[]): Promise<string> {
  let data = ""

  for (const tableName of tableNames) {
    // Get row count - use safe table name escaping
    const escapedTableName = `"${tableName.replace(/"/g, '""')}"`
    const countQuery: any = Object.assign(
      [`SELECT COUNT(*)::bigint as count FROM ${escapedTableName}`],
      { raw: [`SELECT COUNT(*)::bigint as count FROM ${escapedTableName}`] }
    )
    const [countResult] = await (sql as any)(countQuery) as Array<{ count: bigint }>

    const rowCount = Number(countResult.count)

    if (rowCount === 0) {
      continue
    }

    data += `-- Data for table ${tableName} (${rowCount} rows)\n`

    // Get all rows - use safe table name escaping
    const escapedTableName = `"${tableName.replace(/"/g, '""')}"`
    const selectQuery: any = Object.assign(
      [`SELECT * FROM ${escapedTableName}`],
      { raw: [`SELECT * FROM ${escapedTableName}`] }
    )
    const rows = await (sql as any)(selectQuery) as any[]

    if (rows.length > 0) {
      // Get column names
      const columns = Object.keys(rows[0])
      
      // Generate INSERT statements
      for (const row of rows) {
        const values = columns.map(col => {
          const value = row[col]
          if (value === null) return "NULL"
          if (typeof value === "string") {
            return `'${value.replace(/'/g, "''")}'`
          }
          if (value instanceof Date) {
            return `'${value.toISOString()}'`
          }
          if (typeof value === "object") {
            return `'${JSON.stringify(value).replace(/'/g, "''")}'`
          }
          return String(value)
        })

        data += `INSERT INTO ${tableName} (${columns.join(", ")}) VALUES (${values.join(", ")});\n`
      }
    }

    data += "\n"
  }

  return data
}

async function exportDatabase(options: ExportOptions) {
  console.log("")
  console.log("📦 Database Export Script")
  console.log("=" .repeat(60))
  console.log("")

  try {
    // Get database info
    console.log("🔍 Gathering database information...")
    const dbInfo = await getDatabaseInfo()
    const env = isProduction() ? "PRODUCTION" : "DEVELOPMENT"
    
    console.log(`   Environment: ${env}`)
    console.log(`   Database: ${dbInfo.name}`)
    console.log(`   User: ${dbInfo.user}`)
    console.log(`   Size: ${dbInfo.size}`)
    console.log(`   Tables: ${dbInfo.tableCount}`)
    console.log("")

    // Get table names
    console.log("📋 Listing tables...")
    const tableNames = await getTableNames()
    console.log(`   Found ${tableNames.length} tables`)
    console.log("")

    // Build export content
    let exportContent = ""
    
    // Header with metadata
    exportContent += `-- ============================================================================\n`
    exportContent += `-- Database Export\n`
    exportContent += `-- ============================================================================\n`
    exportContent += `-- Export Type: ${options.schemaOnly ? "Schema Only" : "Schema + Data"}\n`
    exportContent += `-- Environment: ${env}\n`
    exportContent += `-- Database: ${dbInfo.name}\n`
    exportContent += `-- Export Date: ${new Date().toISOString()}\n`
    exportContent += `-- Database Version: ${dbInfo.version.split("\n")[0]}\n`
    exportContent += `-- ============================================================================\n\n`

    // Export schema
    console.log("📐 Exporting schema...")
    const schema = await exportSchema(tableNames)
    exportContent += schema

    // Export data if requested
    if (!options.schemaOnly) {
      console.log("💾 Exporting data...")
      const data = await exportData(tableNames)
      exportContent += `-- ============================================================================\n`
      exportContent += `-- Data Export\n`
      exportContent += `-- ============================================================================\n\n`
      exportContent += data
    }

    // Determine output file
    const timestamp = new Date().toISOString().replace(/[:.]/g, "-").split("T")[0] + "_" + 
                      new Date().toISOString().replace(/[:.]/g, "-").split("T")[1].split(".")[0]
    const type = options.schemaOnly ? "schema" : "full"
    const outputFile = options.output || `database_${type}_${timestamp}.sql`

    // Write to file
    console.log(`💾 Writing to file: ${outputFile}...`)
    writeFileSync(outputFile, exportContent, "utf-8")

    const fileSize = (exportContent.length / 1024 / 1024).toFixed(2)
    console.log("")
    console.log("✅ Export completed successfully")
    console.log(`   File: ${outputFile}`)
    console.log(`   Size: ${fileSize} MB`)
    console.log("")
    console.log("=" .repeat(60))

  } catch (error: any) {
    console.error("")
    console.error("❌ Export failed:", error.message)
    console.error("")
    if (error.stack) {
      console.error(error.stack)
    }
    process.exit(1)
  }
}

// Parse command line arguments
const args = process.argv.slice(2)
const options: ExportOptions = {
  schemaOnly: args.includes("--schema-only"),
  output: args.find(arg => arg.startsWith("--output="))?.split("=")[1],
}

if (!options.schemaOnly && !args.includes("--with-data")) {
  console.error("Error: Specify either --schema-only or --with-data")
  process.exit(1)
}

exportDatabase(options)

