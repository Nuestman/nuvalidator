/**
 * DANGER: This script PURGES ALL TABLES AND DATA from the database
 * 
 * WARNING: This is a destructive operation that cannot be undone!
 * Only run this if you are absolutely sure you want to delete all data.
 * 
 * Usage:
 *   npx tsx scripts/008_purge_production_database.ts
 * 
 * This script:
 * 1. Loads environment variables from .env.local (or .env as fallback)
 * 2. Connects to the database (via DATABASE_URL from environment)
 * 3. Drops all tables in the correct order (respecting foreign keys)
 * 4. Confirms all data is deleted
 * 
 * IMPORTANT: Make sure DATABASE_URL in your .env.local points to the correct database!
 * This script will purge whatever database DATABASE_URL is pointing to.
 */

// Load environment variables from .env.local
import dotenv from "dotenv"
import { join } from "path"

// Load .env.local file (Next.js uses .env.local by default)
dotenv.config({ path: join(process.cwd(), ".env.local") })
// Fallback to .env if .env.local doesn't exist
dotenv.config({ path: join(process.cwd(), ".env") })

import { neon } from "@neondatabase/serverless"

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

// Safety check - show which database will be purged
let dbIndicator = "unknown"
try {
  const url = new URL(databaseUrl)
  const hostname = url.hostname || "unknown"
  dbIndicator = hostname.split(".")[0] || hostname
  
  // Warn if this looks like production
  if (hostname.includes("production") || hostname.includes("prod")) {
    console.log("⚠️  WARNING: Database hostname contains 'production' or 'prod'")
  }
} catch {
  console.log("⚠️  Database URL configured (format check skipped)")
}

console.log("⚠️  Database to purge:", dbIndicator)

const sql = neon(databaseUrl)

// List of all tables in dependency order (tables with foreign keys first)
// Order: Child tables (with foreign keys) -> Parent tables -> Independent tables
const tables = [
  // ============================================================================
  // Level 1: Most dependent tables (have foreign keys to multiple parent tables)
  // ============================================================================
  "event_attendance",              // depends on: events, members
  "volunteer_schedules",           // depends on: events, users
  "ministry_members",              // depends on: ministries, members
  "prayer_responses",              // depends on: prayer_requests, users
  "expense_transactions",          // depends on: expense_categories, users, tenants
  "income_transactions",           // depends on: income_categories, members, users, tenants
  "budgets",                       // depends on: users, income_categories/expense_categories, tenants
  
  // ============================================================================
  // Level 2: Notification system tables (depend on tenants, users)
  // ============================================================================
  "notifications",                 // depends on: tenants, users
  "notification_logs",             // depends on: notifications
  "user_notification_preferences", // depends on: users, tenants
  "notification_templates",        // depends on: tenants
  "tenant_notification_settings",  // depends on: tenants
  
  // ============================================================================
  // Level 3: Tenant-dependent content tables
  // ============================================================================
  "prayer_requests",               // depends on: members, prayer_categories, tenants
  "events",                        // depends on: ministries, users, event_types, tenants
  "announcements",                 // depends on: users, announcement_categories, tenants
  
  // ============================================================================
  // Level 4: User and member dependent tables
  // ============================================================================
  "members",                       // depends on: users, tenants
  "sessions",                      // depends on: users, tenants
  "user_roles",                    // junction table: depends on: users, roles, tenants
  
  // ============================================================================
  // Level 5: Audit and platform tables
  // ============================================================================
  "audit_logs",                    // depends on: users, tenants
  "platform_audit_logs",           // depends on: users (system_user_id)
  
  // ============================================================================
  // Level 6: Core entity tables
  // ============================================================================
  "users",                         // depends on: tenants (optional for system super users)
  "ministries",                    // depends on: users, tenants
  
  // ============================================================================
  // Level 7: Category and configuration tables
  // ============================================================================
  "expense_categories",            // depends on: tenants
  "income_categories",             // depends on: tenants
  "prayer_categories",             // independent
  "announcement_categories",       // independent
  "event_types",                   // independent
  "roles",                         // independent (system-wide)
  
  // ============================================================================
  // Level 8: Settings and tenant tables
  // ============================================================================
  "system_settings",               // depends on: tenants
  "tenants",                       // root table (no dependencies)
]

async function purgeProductionDatabase() {
  console.log("⚠️  DANGER: Production Database Purge Script")
  console.log("=" .repeat(60))
  console.log("")
  console.log("This will DELETE ALL TABLES AND DATA from production database")
  console.log("")
  console.log("Database URL:", databaseUrl.replace(/:[^:@]+@/, ":****@")) // Mask password
  console.log("")
  
  // Final confirmation
  console.log("❌ THIS OPERATION CANNOT BE UNDONE ❌")
  console.log("")
  console.log("To proceed, you must:")
  console.log("1. Have a backup of your production data")
  console.log("2. Be absolutely certain you want to delete everything")
  console.log("3. Verify the database indicator above matches your target")
  console.log("")
  console.log("⚠️  Press Ctrl+C now to abort, or wait 10 seconds to continue...")
  
  // Wait 10 seconds for user to abort
  await new Promise(resolve => setTimeout(resolve, 10000))
  
  console.log("")
  console.log("Proceeding with purge...")
  console.log("")

  try {
    // Start transaction-like operation
    console.log("🔍 Checking existing tables...")
    
    // Get list of existing tables
    const existingTables = await sql`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
        AND table_type = 'BASE TABLE'
      ORDER BY table_name
    `
    
    const tableNames = existingTables.map((t: any) => t.table_name)
    console.log(`   Found ${tableNames.length} tables: ${tableNames.join(", ")}`)
    console.log("")

    // Drop tables in dependency order (CASCADE handles foreign keys)
    console.log("🗑️  Dropping tables (in dependency order)...")
    console.log(`   Will attempt to drop ${tables.length} tables`)
    console.log("")
    
    let droppedCount = 0
    let skippedCount = 0
    let errorCount = 0
    
    for (const table of tables) {
      if (tableNames.includes(table)) {
        try {
          console.log(`   [${droppedCount + 1}/${tables.length}] Dropping: ${table}`)
          // Table names cannot be parameterized in SQL template literals
          // Since table names are controlled and validated, we construct the query safely
          // Escape table name to prevent SQL injection (double quotes for PostgreSQL identifiers)
          const escapedTableName = `"${table.replace(/"/g, '""')}"`
          // Construct template literal array (tagged templates receive array of strings)
          const query: TemplateStringsArray = Object.assign(
            [`DROP TABLE IF EXISTS ${escapedTableName} CASCADE`],
            { raw: [`DROP TABLE IF EXISTS ${escapedTableName} CASCADE`] }
          ) as TemplateStringsArray
          await (sql as any)(query)
          console.log(`      ✅ Dropped: ${table}`)
          droppedCount++
        } catch (error: any) {
          console.error(`      ⚠️  Error dropping ${table}:`, error.message)
          errorCount++
          // Continue with other tables
        }
      } else {
        skippedCount++
      }
    }
    
    console.log("")
    console.log(`   Summary: ${droppedCount} dropped, ${skippedCount} not found, ${errorCount} errors`)
    
    // Drop any remaining tables (in case we missed some)
    console.log("")
    console.log("🔍 Checking for remaining tables...")
    const remainingTables = await sql`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
        AND table_type = 'BASE TABLE'
      ORDER BY table_name
    `
    
    if (remainingTables.length > 0) {
      const remaining = remainingTables.map((t: any) => t.table_name)
      console.log(`   Found ${remaining.length} remaining tables: ${remaining.join(", ")}`)
      
      for (const table of remaining) {
        try {
          console.log(`   Dropping remaining table: ${table}`)
          // Use safe table name escaping
          const escapedTableName = `"${table.replace(/"/g, '""')}"`
          const query: TemplateStringsArray = Object.assign(
            [`DROP TABLE IF EXISTS ${escapedTableName} CASCADE`],
            { raw: [`DROP TABLE IF EXISTS ${escapedTableName} CASCADE`] }
          ) as TemplateStringsArray
          await (sql as any)(query)
          console.log(`   ✅ Dropped: ${table}`)
          droppedCount++
        } catch (error: any) {
          console.error(`   ⚠️  Error dropping ${table}:`, error.message)
          errorCount++
        }
      }
    }
    
    // Final verification
    console.log("")
    console.log("🔍 Final verification...")
    const finalCheck = await sql`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
        AND table_type = 'BASE TABLE'
    `
    
    if (finalCheck.length === 0) {
      console.log("")
      console.log("✅ SUCCESS: All tables have been purged from production database")
      console.log("   The database is now empty")
    } else {
      console.log("")
      console.log("⚠️  WARNING: Some tables still exist:")
      finalCheck.forEach((t: any) => console.log(`   - ${t.table_name}`))
    }
    
    console.log("")
    console.log("=" .repeat(60))
    console.log("Purge operation completed")
    
  } catch (error: any) {
    console.error("")
    console.error("❌ Error during purge operation:", error.message)
    console.error(error)
    process.exit(1)
  }
}

// Run the purge
purgeProductionDatabase()
  .then(() => {
    console.log("")
    console.log("Script completed")
    process.exit(0)
  })
  .catch((error) => {
    console.error("Fatal error:", error)
    process.exit(1)
  })

