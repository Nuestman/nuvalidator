/**
 * Migration: Add tenant_id to Configuration Tables
 * This script adds tenant_id to prayer_categories, announcement_categories, and event_types
 * Run this if these columns are missing after running 016_multi_tenancy_schema.sql
 */

// Load environment variables from .env.local
import dotenv from "dotenv"
import { join } from "path"

// Load .env.local file (Next.js uses .env.local by default)
dotenv.config({ path: join(process.cwd(), ".env.local") })
// Fallback to .env if .env.local doesn't exist
dotenv.config({ path: join(process.cwd(), ".env") })

import { sql } from "../lib/db"

async function addTenantIdToConfigurationTables() {
  console.log("[Migration] Starting: Add tenant_id to configuration tables...")

  try {
    // Step 1: Add tenant_id to prayer_categories
    console.log("[Migration] Adding tenant_id to prayer_categories...")
    const prayerCategoriesCheck = await sql`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_name = 'prayer_categories' AND column_name = 'tenant_id'
      LIMIT 1
    ` as Array<{ column_name: string }>

    if (prayerCategoriesCheck.length === 0) {
      await sql`ALTER TABLE prayer_categories ADD COLUMN tenant_id INTEGER REFERENCES tenants(id)`
      await sql`CREATE INDEX IF NOT EXISTS idx_prayer_categories_tenant_id ON prayer_categories(tenant_id)`
      
      // Remove unique constraint on name, make it unique per tenant
      await sql`ALTER TABLE prayer_categories DROP CONSTRAINT IF EXISTS prayer_categories_name_key`
      await sql`DROP INDEX IF EXISTS prayer_categories_name_key`
      await sql`CREATE UNIQUE INDEX IF NOT EXISTS idx_prayer_categories_tenant_name ON prayer_categories(tenant_id, name) WHERE tenant_id IS NOT NULL`
      
      console.log("[Migration] ✅ Added tenant_id to prayer_categories")
    } else {
      console.log("[Migration] ⏭️  prayer_categories already has tenant_id column")
    }

    // Step 2: Add tenant_id to announcement_categories
    console.log("[Migration] Adding tenant_id to announcement_categories...")
    const announcementCategoriesCheck = await sql`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_name = 'announcement_categories' AND column_name = 'tenant_id'
      LIMIT 1
    ` as Array<{ column_name: string }>

    if (announcementCategoriesCheck.length === 0) {
      await sql`ALTER TABLE announcement_categories ADD COLUMN tenant_id INTEGER REFERENCES tenants(id)`
      await sql`CREATE INDEX IF NOT EXISTS idx_announcement_categories_tenant_id ON announcement_categories(tenant_id)`
      
      // Remove unique constraint on name, make it unique per tenant
      await sql`ALTER TABLE announcement_categories DROP CONSTRAINT IF EXISTS announcement_categories_name_key`
      await sql`DROP INDEX IF EXISTS announcement_categories_name_key`
      await sql`CREATE UNIQUE INDEX IF NOT EXISTS idx_announcement_categories_tenant_name ON announcement_categories(tenant_id, name) WHERE tenant_id IS NOT NULL`
      
      console.log("[Migration] ✅ Added tenant_id to announcement_categories")
    } else {
      console.log("[Migration] ⏭️  announcement_categories already has tenant_id column")
    }

    // Step 3: Add tenant_id to event_types
    console.log("[Migration] Adding tenant_id to event_types...")
    const eventTypesCheck = await sql`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_name = 'event_types' AND column_name = 'tenant_id'
      LIMIT 1
    ` as Array<{ column_name: string }>

    if (eventTypesCheck.length === 0) {
      await sql`ALTER TABLE event_types ADD COLUMN tenant_id INTEGER REFERENCES tenants(id)`
      await sql`CREATE INDEX IF NOT EXISTS idx_event_types_tenant_id ON event_types(tenant_id)`
      
      // Remove unique constraint on name, make it unique per tenant
      await sql`ALTER TABLE event_types DROP CONSTRAINT IF EXISTS event_types_name_key`
      await sql`DROP INDEX IF EXISTS event_types_name_key`
      await sql`CREATE UNIQUE INDEX IF NOT EXISTS idx_event_types_tenant_name ON event_types(tenant_id, name) WHERE tenant_id IS NOT NULL`
      
      console.log("[Migration] ✅ Added tenant_id to event_types")
    } else {
      console.log("[Migration] ⏭️  event_types already has tenant_id column")
    }

    console.log("[Migration] ✅ Migration completed successfully!")
    console.log("[Migration] Note: Existing categories will have tenant_id = NULL")
    console.log("[Migration] New categories created will require tenant_id to be set")

  } catch (error) {
    console.error("[Migration] ❌ Migration failed:", error)
    throw error
  }
}

// Run the migration
if (require.main === module) {
  addTenantIdToConfigurationTables()
    .then(() => {
      console.log("[Migration] Script completed successfully")
      process.exit(0)
    })
    .catch((error) => {
      console.error("[Migration] Script failed:", error)
      process.exit(1)
    })
}

export { addTenantIdToConfigurationTables }



