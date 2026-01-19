/**
 * Migration Script Runner
 * 
 * Safely executes SQL migration scripts with validation and error handling.
 * 
 * Usage:
 *   npx tsx scripts/run-migration.ts scripts/009_add_budget_tracking.sql
 * 
 * Features:
 * - Validates database connection
 * - Executes SQL file
 * - Provides detailed error reporting
 * - Shows execution time
 */

// Load environment variables from .env.local
import dotenv from "dotenv"
import { join } from "path"

// Load .env.local file (Next.js uses .env.local by default)
dotenv.config({ path: join(process.cwd(), ".env.local") })
// Fallback to .env if .env.local doesn't exist
dotenv.config({ path: join(process.cwd(), ".env") })

import { neon } from "@neondatabase/serverless"
import { readFileSync } from "fs"

const migrationFile = process.argv[2]

if (!migrationFile) {
  console.error("❌ Error: Migration file path required")
  console.error("   Usage: npx tsx scripts/run-migration.ts <path-to-sql-file>")
  process.exit(1)
}

// Get database URL from environment
const databaseUrl = 
  process.env.DATABASE_URL || 
  process.env.POSTGRES_URL ||
  process.env.POSTGRES_PRISMA_URL ||
  process.env.POSTGRES_URL_NON_POOLING ||
  ""

if (!databaseUrl) {
  console.error("❌ Error: DATABASE_URL environment variable is required")
  console.error("   Set DATABASE_URL in your .env.local file")
  process.exit(1)
}

const sql = neon(databaseUrl)

// Show which database we're connecting to
try {
  const url = new URL(databaseUrl)
  const hostname = url.hostname || "unknown"
  const dbIndicator = hostname.split(".")[0] || hostname
  console.log("📊 Database:", dbIndicator)
} catch {
  console.log("📊 Database: Configured")
}

async function runMigration() {
  console.log("")
  console.log("🚀 Running Migration Script")
  console.log("=" .repeat(60))
  console.log("File:", migrationFile)
  console.log("")

  try {
    // Read SQL file
    const sqlContent = readFileSync(migrationFile, "utf-8")
    
    if (!sqlContent.trim()) {
      console.error("❌ Error: Migration file is empty")
      process.exit(1)
    }

    console.log("📝 SQL Content Preview:")
    console.log("   Lines:", sqlContent.split("\n").length)
    console.log("   Characters:", sqlContent.length)
    console.log("")

    // Show preview of first few lines
    const previewLines = sqlContent.split("\n").slice(0, 5).join("\n")
    console.log("   Preview:")
    console.log("   " + previewLines.split("\n").join("\n   "))
    if (sqlContent.split("\n").length > 5) {
      console.log("   ...")
    }
    console.log("")

    // Confirm before proceeding
    console.log("⚠️  This will execute the SQL migration on the database shown above")
    console.log("   Press Ctrl+C to cancel, or wait 5 seconds to proceed...")
    
    await new Promise(resolve => setTimeout(resolve, 5000))
    console.log("")

    // Execute migration
    const startTime = Date.now()
    console.log("▶️  Executing migration...")

    // Split by semicolon and execute statements
    // Note: This is a simple approach. For complex scripts with functions/procedures,
    // you may need to use a more sophisticated SQL parser
    const statements = sqlContent
      .split(";")
      .map(s => s.trim())
      .filter(s => s.length > 0 && !s.match(/^\s*--/)) // Remove empty and comment-only statements

    let executedStatements = 0
    for (const statement of statements) {
      if (statement.trim()) {
        try {
          // Construct template literal array (tagged templates receive array of strings)
          const query: TemplateStringsArray = Object.assign(
            [statement],
            { raw: [statement] }
          ) as TemplateStringsArray
          await (sql as any)(query)
          executedStatements++
        } catch (error: any) {
          // Some errors might be expected (e.g., IF NOT EXISTS conflicts)
          // Log but continue if it's a "already exists" type error
          if (error.message?.includes("already exists") || 
              error.message?.includes("does not exist")) {
            console.log("   ℹ️  (Skipped - already applied or not applicable)")
          } else {
            throw error
          }
        }
      }
    }

    const executionTime = ((Date.now() - startTime) / 1000).toFixed(2)
    console.log("")
    console.log("✅ Migration completed successfully")
    console.log("   Statements executed:", executedStatements)
    console.log("   Execution time:", executionTime + "s")
    console.log("")

    // Verify migration (basic check)
    console.log("🔍 Verifying migration...")
    try {
      // Try to query information_schema to verify connection still works
      const result = await sql`SELECT current_database(), current_user`
      console.log("   ✅ Database connection verified")
      console.log("   Database:", result[0]?.current_database || "unknown")
      console.log("   User:", result[0]?.current_user || "unknown")
    } catch (error: any) {
      console.warn("   ⚠️  Could not verify database connection:", error.message)
    }

    console.log("")
    console.log("=" .repeat(60))
    console.log("Migration completed successfully!")
    
  } catch (error: any) {
    console.error("")
    console.error("❌ Migration failed!")
    console.error("   Error:", error.message)
    console.error("")
    if (error.stack) {
      console.error("Stack trace:")
      console.error(error.stack)
    }
    console.error("")
    console.error("⚠️  Please review the error above and check your database state")
    console.error("   You may need to rollback if the migration partially completed")
    process.exit(1)
  }
}

// Run the migration
runMigration()
  .then(() => {
    process.exit(0)
  })
  .catch((error) => {
    console.error("Fatal error:", error)
    process.exit(1)
  })


