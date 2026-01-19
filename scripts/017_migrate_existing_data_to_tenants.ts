/**
 * Data Migration Script: Migrate Existing Data to Multi-Tenancy
 * 
 * This script:
 * 1. Creates a default tenant
 * 2. Assigns all existing users to the default tenant
 * 3. Migrates all existing data to the default tenant
 * 4. Migrates user roles from users.role to user_roles table
 * 
 * Run this AFTER running 016_multi_tenancy_schema.sql
 */

import { sql } from "../lib/db"

async function migrateToMultiTenancy() {
  console.log("[Migration] Starting multi-tenancy data migration...")

  try {
    // Step 1: Create default tenant
    console.log("[Migration] Creating default tenant...")
    const defaultTenant = await sql`
      INSERT INTO tenants (name, is_active)
      VALUES ('Default Church', true)
      ON CONFLICT DO NOTHING
      RETURNING id
    ` as Array<{ id: number }>

    let tenantId: number
    if (defaultTenant.length > 0) {
      tenantId = defaultTenant[0].id
      console.log(`[Migration] Default tenant created with id: ${tenantId}`)
    } else {
      // Tenant already exists, get it
      const existing = await sql`
        SELECT id FROM tenants WHERE name = 'Default Church' LIMIT 1
      ` as Array<{ id: number }>
      tenantId = existing[0].id
      console.log(`[Migration] Using existing tenant with id: ${tenantId}`)
    }

    // Step 2: Update users to have tenant_id
    console.log("[Migration] Assigning users to default tenant...")
    const usersUpdated = await sql`
      UPDATE users
      SET tenant_id = ${tenantId}
      WHERE tenant_id IS NULL
    `
    console.log(`[Migration] Updated ${usersUpdated.count || 0} users`)

    // Step 3: Migrate user roles from users.role to user_roles table
    console.log("[Migration] Migrating user roles to user_roles table...")
    const users = await sql`
      SELECT id, role FROM users WHERE role IS NOT NULL
    ` as Array<{ id: number; role: string }>

    for (const user of users) {
      // Get role_id from roles table
      const role = await sql`
        SELECT id FROM roles WHERE name = ${user.role} LIMIT 1
      ` as Array<{ id: number }>

      if (role.length > 0) {
        // Insert into user_roles, ignoring conflicts
        await sql`
          INSERT INTO user_roles (user_id, role_id, tenant_id)
          VALUES (${user.id}, ${role[0].id}, ${tenantId})
          ON CONFLICT (user_id, role_id, tenant_id) DO NOTHING
        `
      }
    }
    console.log(`[Migration] Migrated roles for ${users.length} users`)

    // Step 4: Update sessions to have tenant_id
    console.log("[Migration] Updating sessions with tenant_id...")
    await sql`
      UPDATE sessions s
      SET tenant_id = u.tenant_id
      FROM users u
      WHERE s.user_id = u.id AND s.tenant_id IS NULL
    `

    // Step 5: Migrate all tenant-specific data
    console.log("[Migration] Migrating tenant-specific data...")

    // Members - assign tenant_id based on user's tenant_id
    await sql`
      UPDATE members m
      SET tenant_id = u.tenant_id
      FROM users u
      WHERE m.user_id = u.id AND m.tenant_id IS NULL AND u.tenant_id IS NOT NULL
    `
    
    // For any members without a user or with users without tenant_id, assign to default tenant
    await sql`
      UPDATE members
      SET tenant_id = ${tenantId}
      WHERE tenant_id IS NULL
    `
    
    const memberCount = await sql`
      SELECT COUNT(*) as count FROM members WHERE tenant_id IS NULL
    ` as Array<{ count: string }>
    
    if (Number(memberCount[0].count) > 0) {
      console.warn(`[Migration] Warning: ${memberCount[0].count} members still have NULL tenant_id`)
    } else {
      console.log("[Migration] Migrated all members")
    }

    // Income categories - assign to tenant
    await sql`
      UPDATE income_categories
      SET tenant_id = ${tenantId}
      WHERE tenant_id IS NULL
    `
    console.log("[Migration] Migrated income categories")

    // Expense categories
    await sql`
      UPDATE expense_categories
      SET tenant_id = ${tenantId}
      WHERE tenant_id IS NULL
    `
    console.log("[Migration] Migrated expense categories")

    // Income transactions
    await sql`
      UPDATE income_transactions it
      SET tenant_id = COALESCE(
        (SELECT tenant_id FROM members WHERE id = it.member_id),
        (SELECT tenant_id FROM users WHERE id = it.recorded_by),
        ${tenantId}
      )
      WHERE it.tenant_id IS NULL
    `
    console.log("[Migration] Migrated income transactions")

    // Expense transactions
    await sql`
      UPDATE expense_transactions et
      SET tenant_id = COALESCE(
        (SELECT tenant_id FROM users WHERE id = et.recorded_by),
        ${tenantId}
      )
      WHERE et.tenant_id IS NULL
    `
    console.log("[Migration] Migrated expense transactions")

    // Budgets
    await sql`
      UPDATE budgets
      SET tenant_id = ${tenantId}
      WHERE tenant_id IS NULL
    `
    console.log("[Migration] Migrated budgets")

    // Ministries
    await sql`
      UPDATE ministries m
      SET tenant_id = COALESCE(
        (SELECT tenant_id FROM users WHERE id = m.leader_id),
        ${tenantId}
      )
      WHERE m.tenant_id IS NULL
    `
    console.log("[Migration] Migrated ministries")

    // Events
    await sql`
      UPDATE events e
      SET tenant_id = COALESCE(
        (SELECT tenant_id FROM users WHERE id = e.organizer_id),
        (SELECT tenant_id FROM ministries WHERE id = e.ministry_id),
        ${tenantId}
      )
      WHERE e.tenant_id IS NULL
    `
    console.log("[Migration] Migrated events")

    // Prayer requests
    await sql`
      UPDATE prayer_requests pr
      SET tenant_id = (
        SELECT tenant_id FROM members WHERE id = pr.member_id
      )
      WHERE pr.tenant_id IS NULL
    `
    console.log("[Migration] Migrated prayer requests")

    // Announcements
    await sql`
      UPDATE announcements a
      SET tenant_id = (
        SELECT tenant_id FROM users WHERE id = a.published_by
      )
      WHERE a.tenant_id IS NULL
    `
    console.log("[Migration] Migrated announcements")

    // Audit logs
    await sql`
      UPDATE audit_logs al
      SET tenant_id = (
        SELECT tenant_id FROM users WHERE id = al.user_id
      )
      WHERE al.tenant_id IS NULL
    `
    console.log("[Migration] Migrated audit logs")

    // System settings
    await sql`
      UPDATE system_settings
      SET tenant_id = ${tenantId}
      WHERE tenant_id IS NULL
    `
    console.log("[Migration] Migrated system settings")

    // Step 6: Make tenant_id NOT NULL where required (after data migration)
    console.log("[Migration] Making tenant_id NOT NULL where required...")
    
    // First verify all records have tenant_id
    const nullChecks = await sql`
      SELECT 
        (SELECT COUNT(*) FROM members WHERE tenant_id IS NULL) as members_null,
        (SELECT COUNT(*) FROM income_categories WHERE tenant_id IS NULL) as income_cats_null,
        (SELECT COUNT(*) FROM expense_categories WHERE tenant_id IS NULL) as expense_cats_null
    ` as Array<{ members_null: string; income_cats_null: string; expense_cats_null: string }>

    const nullCounts = nullChecks[0]
    if (Number(nullCounts.members_null) > 0 || Number(nullCounts.income_cats_null) > 0 || Number(nullCounts.expense_cats_null) > 0) {
      console.warn("[Migration] Warning: Some records still have NULL tenant_id:", nullCounts)
      console.warn("[Migration] NOT NULL constraints will not be added. Please fix data first.")
    } else {
      // All records have tenant_id, safe to add NOT NULL constraints
      await sql`ALTER TABLE members ALTER COLUMN tenant_id SET NOT NULL`
      console.log("[Migration] Added NOT NULL constraint to members.tenant_id")
      
      // Add NOT NULL to system_settings after migration
      const settingsNull = await sql`
        SELECT COUNT(*) FROM system_settings WHERE tenant_id IS NULL
      ` as Array<{ count: string }>
      
      if (Number(settingsNull[0].count) === 0) {
        await sql`ALTER TABLE system_settings ALTER COLUMN tenant_id SET NOT NULL`
        console.log("[Migration] Added NOT NULL constraint to system_settings.tenant_id")
        
        // Recreate unique index without NULL filter now that it's NOT NULL
        await sql`DROP INDEX IF EXISTS idx_system_settings_tenant_unique`
        await sql`CREATE UNIQUE INDEX idx_system_settings_tenant_unique ON system_settings(tenant_id)`
      }
      
      // Note: income_categories and expense_categories might have NULL for default/system categories
      // Only add NOT NULL if you're sure all categories should belong to a tenant
      // await sql`ALTER TABLE income_categories ALTER COLUMN tenant_id SET NOT NULL`
      // await sql`ALTER TABLE expense_categories ALTER COLUMN tenant_id SET NOT NULL`
    }

    console.log("[Migration] Multi-tenancy data migration completed successfully!")
  } catch (error) {
    console.error("[Migration] Error during migration:", error)
    throw error
  }
}

// Run migration
if (require.main === module) {
  migrateToMultiTenancy()
    .then(() => {
      console.log("[Migration] Migration completed")
      process.exit(0)
    })
    .catch((error) => {
      console.error("[Migration] Migration failed:", error)
      process.exit(1)
    })
}

export { migrateToMultiTenancy }

