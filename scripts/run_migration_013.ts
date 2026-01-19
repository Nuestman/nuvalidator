/**
 * Migration Script: Add avatar_url to members table
 * 
 * Run this script to add the avatar_url column to the members table.
 * 
 * Usage:
 *   npx tsx scripts/run_migration_013.ts
 * 
 * Or execute the SQL directly:
 *   psql $DATABASE_URL -f scripts/013_add_avatar_to_members.sql
 */

import { neon } from "@neondatabase/serverless"
import * as fs from "fs"
import * as path from "path"

const sql = neon(process.env.DATABASE_URL!)

async function runMigration() {
  console.log("🔄 Running migration: Add avatar_url to members table...")
  
  try {
    const migrationSQL = fs.readFileSync(
      path.join(process.cwd(), "scripts", "013_add_avatar_to_members.sql"),
      "utf-8"
    )

    // Split by semicolons and execute each statement
    const statements = migrationSQL
      .split(";")
      .map(s => s.trim())
      .filter(s => s.length > 0 && !s.startsWith("--"))

    for (const statement of statements) {
      if (statement.trim()) {
        // Construct template literal array for Neon SQL (tagged templates receive array of strings)
        const query: TemplateStringsArray = Object.assign(
          [statement],
          { raw: [statement] }
        ) as TemplateStringsArray
        await (sql as any)(query)
        console.log("✅ Executed:", statement.substring(0, 50) + "...")
      }
    }

    console.log("✅ Migration completed successfully!")
  } catch (error) {
    console.error("❌ Migration failed:", error)
    process.exit(1)
  }
}

runMigration()

