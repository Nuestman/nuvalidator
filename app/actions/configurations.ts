"use server"

import { sql } from "@/lib/db"
import { getCurrentUser } from "@/lib/auth"
import { revalidatePath } from "next/cache"

// ============================================================================
// Type Definitions
// ============================================================================

export type ConfigurationType = 
  | "income_categories"
  | "expense_categories"
  | "prayer_categories"
  | "announcement_categories"
  | "event_types"
  | "user_roles"

export interface ConfigurationItem {
  id: number
  name: string
  description?: string
  is_active: boolean
  display_order: number
  created_at: Date
  updated_at: Date
  // Additional fields for specific types
  budget_limit?: number // For expense_categories
  permissions?: any // For user_roles
  is_system_role?: boolean // For user_roles
}

// ============================================================================
// Get All Configurations
// ============================================================================

export async function getConfigurations(type: ConfigurationType) {
  try {
    const user = await getCurrentUser()
    if (!user || user.role !== "admin" || !user.tenant_id) {
      throw new Error("Unauthorized: Only admins can access configurations")
    }

    const tenantId = user.tenant_id
    let result: Array<ConfigurationItem>
    
    // Helper to check if table exists
    const checkTableExists = async (tableName: string): Promise<boolean> => {
      try {
        const check = await sql`
          SELECT 1 FROM information_schema.tables 
          WHERE table_name = ${tableName}
          LIMIT 1
        `
        return Array.isArray(check) && check.length > 0
      } catch {
        return false
      }
    }

    // Helper to check if display_order column exists
    const checkColumnExists = async (tableName: string): Promise<boolean> => {
      try {
        const check = await sql`
          SELECT 1 FROM information_schema.columns 
          WHERE table_name = ${tableName} AND column_name = 'display_order'
          LIMIT 1
        `
        return Array.isArray(check) && check.length > 0
      } catch {
        return false
      }
    }

    switch (type) {
      case "income_categories":
      case "expense_categories":
      case "prayer_categories":
      case "announcement_categories":
      case "event_types": {
        // These tables don't exist in NuValidator - return empty array
        return { success: true, data: [] }
      }
      case "income_categories_old": {
        const hasDisplayOrder = await checkColumnExists("income_categories")
        if (hasDisplayOrder) {
          result = await sql`
            SELECT 
              id, 
              name, 
              description, 
              is_active, 
              created_at, 
              updated_at,
              COALESCE(display_order, 0) as display_order
            FROM income_categories
            WHERE tenant_id = ${tenantId}
            ORDER BY COALESCE(display_order, 0) ASC, name ASC
          ` as Array<ConfigurationItem>
        } else {
          result = await sql`
            SELECT 
              id, 
              name, 
              description, 
              is_active, 
              created_at, 
              updated_at, 
              0 as display_order 
            FROM income_categories
            WHERE tenant_id = ${tenantId}
            ORDER BY name ASC
          ` as Array<ConfigurationItem>
        }
        break
      }
      case "expense_categories": {
        const hasDisplayOrder = await checkColumnExists("expense_categories")
        if (hasDisplayOrder) {
          result = await sql`
            SELECT 
              id, 
              name, 
              description, 
              budget_limit,
              is_active, 
              created_at, 
              updated_at,
              COALESCE(display_order, 0) as display_order
            FROM expense_categories
            WHERE tenant_id = ${tenantId}
            ORDER BY COALESCE(display_order, 0) ASC, name ASC
          ` as Array<ConfigurationItem>
        } else {
          result = await sql`
            SELECT 
              id, 
              name, 
              description, 
              budget_limit, 
              is_active, 
              created_at, 
              updated_at, 
              0 as display_order 
            FROM expense_categories
            WHERE tenant_id = ${tenantId}
            ORDER BY name ASC
          ` as Array<ConfigurationItem>
        }
        break
      }
      case "prayer_categories": {
        try {
          const hasDisplayOrder = await checkColumnExists("prayer_categories")
          if (hasDisplayOrder) {
            result = await sql`
              SELECT * FROM prayer_categories
              WHERE tenant_id = ${tenantId}
              ORDER BY COALESCE(display_order, 0) ASC, name ASC
            ` as Array<ConfigurationItem>
          } else {
            result = await sql`
              SELECT *, 0 as display_order FROM prayer_categories
              WHERE tenant_id = ${tenantId}
              ORDER BY name ASC
            ` as Array<ConfigurationItem>
          }
        } catch {
          // Table doesn't exist yet, return empty array
          result = []
        }
        break
      }
      case "announcement_categories": {
        try {
          const hasDisplayOrder = await checkColumnExists("announcement_categories")
          if (hasDisplayOrder) {
            result = await sql`
              SELECT * FROM announcement_categories
              WHERE tenant_id = ${tenantId}
              ORDER BY COALESCE(display_order, 0) ASC, name ASC
            ` as Array<ConfigurationItem>
          } else {
            result = await sql`
              SELECT *, 0 as display_order FROM announcement_categories
              WHERE tenant_id = ${tenantId}
              ORDER BY name ASC
            ` as Array<ConfigurationItem>
          }
        } catch {
          result = []
        }
        break
      }
      case "event_types": {
        try {
          const hasDisplayOrder = await checkColumnExists("event_types")
          if (hasDisplayOrder) {
            result = await sql`
              SELECT * FROM event_types
              WHERE tenant_id = ${tenantId}
              ORDER BY COALESCE(display_order, 0) ASC, name ASC
            ` as Array<ConfigurationItem>
          } else {
            result = await sql`
              SELECT *, 0 as display_order FROM event_types
              WHERE tenant_id = ${tenantId}
              ORDER BY name ASC
            ` as Array<ConfigurationItem>
          }
        } catch {
          result = []
        }
        break
      }
      case "user_roles": {
        // Check if roles table exists (NuValidator uses 'roles' not 'user_roles')
        const rolesTableExists = await checkTableExists("roles")
        if (!rolesTableExists) {
          return { success: true, data: [] }
        }
        
        try {
          const hasDisplayOrder = await checkColumnExists("roles")
          if (hasDisplayOrder) {
            result = await sql`
              SELECT 
                id,
                name,
                description,
                is_active,
                created_at,
                updated_at,
                COALESCE(display_order, 0) as display_order
              FROM roles
              WHERE tenant_id = ${tenantId} OR tenant_id IS NULL
              ORDER BY COALESCE(display_order, 0) ASC, name ASC
            ` as Array<ConfigurationItem>
          } else {
            result = await sql`
              SELECT 
                id,
                name,
                description,
                is_active,
                created_at,
                updated_at,
                0 as display_order
              FROM roles
              WHERE tenant_id = ${tenantId} OR tenant_id IS NULL
              ORDER BY name ASC
            ` as Array<ConfigurationItem>
          }
        } catch (error) {
          console.error("[NuValidator] Error fetching roles:", error)
          result = []
        }
        break
      }
      default:
        throw new Error(`Unknown configuration type: ${type}`)
    }

    // Ensure display_order exists in all items, defaulting to 0 if missing
    result = result.map(item => ({
      ...item,
      display_order: (item as any).display_order ?? 0
    }))

    return { success: true, data: result }
  } catch (error) {
    console.error(`[ChurchMGT] Error fetching ${type}:`, error)
    return { 
      error: error instanceof Error ? error.message : "Failed to fetch configurations" 
    }
  }
}

// ============================================================================
// Get Single Configuration
// ============================================================================

export async function getConfiguration(type: ConfigurationType, id: number) {
  try {
    const user = await getCurrentUser()
    if (!user || user.role !== "admin" || !user.tenant_id) {
      throw new Error("Unauthorized: Only admins can access configurations")
    }

    const tenantId = user.tenant_id
    let result: Array<ConfigurationItem>

    switch (type) {
      case "income_categories":
        result = await sql`
          SELECT * FROM income_categories WHERE id = ${id} AND tenant_id = ${tenantId}
        ` as Array<ConfigurationItem>
        break
      case "expense_categories":
        result = await sql`
          SELECT * FROM expense_categories WHERE id = ${id} AND tenant_id = ${tenantId}
        ` as Array<ConfigurationItem>
        break
      case "prayer_categories":
        result = await sql`
          SELECT * FROM prayer_categories WHERE id = ${id} AND tenant_id = ${tenantId}
        ` as Array<ConfigurationItem>
        break
      case "announcement_categories":
        result = await sql`
          SELECT * FROM announcement_categories WHERE id = ${id} AND tenant_id = ${tenantId}
        ` as Array<ConfigurationItem>
        break
      case "event_types":
        result = await sql`
          SELECT * FROM event_types WHERE id = ${id} AND tenant_id = ${tenantId}
        ` as Array<ConfigurationItem>
        break
      case "user_roles":
        result = await sql`
          SELECT * FROM user_roles WHERE id = ${id}
        ` as Array<ConfigurationItem>
        break
      default:
        throw new Error(`Unknown configuration type: ${type}`)
    }

    if (result.length === 0) {
      return { error: "Configuration not found" }
    }

    return { success: true, data: result[0] }
  } catch (error) {
    console.error(`[ChurchMGT] Error fetching ${type}:`, error)
    return { 
      error: error instanceof Error ? error.message : "Failed to fetch configuration" 
    }
  }
}

// ============================================================================
// Create Configuration
// ============================================================================

export async function createConfiguration(type: ConfigurationType, formData: FormData) {
  try {
    const user = await getCurrentUser()
    if (!user || user.role !== "admin") {
      return { error: "Unauthorized: Only admins can create configurations" }
    }

    const name = formData.get("name") as string
    const description = formData.get("description") as string
    const displayOrder = formData.get("display_order") as string
    const isActive = formData.get("is_active") === "true" || formData.get("is_active") === null

    if (!name || name.trim().length === 0) {
      return { error: "Name is required" }
    }

    // Get tenant_id from current user
    const tenantId = user.tenant_id
    if (!tenantId) {
      return { error: "No tenant associated with your account" }
    }

    // Handle special fields based on type
    switch (type) {
      case "income_categories":
        await sql`
          INSERT INTO income_categories (name, description, display_order, is_active, tenant_id)
          VALUES (
            ${name.trim()}, 
            ${description?.trim() || null}, 
            ${displayOrder ? Number.parseInt(displayOrder) : 0},
            ${isActive},
            ${tenantId}
          )
        `
        break
      case "expense_categories": {
        const budgetLimit = formData.get("budget_limit") as string
        await sql`
          INSERT INTO expense_categories (name, description, display_order, is_active, budget_limit, tenant_id)
          VALUES (
            ${name.trim()}, 
            ${description?.trim() || null}, 
            ${displayOrder ? Number.parseInt(displayOrder) : 0},
            ${isActive},
            ${budgetLimit ? Number.parseFloat(budgetLimit) : null},
            ${tenantId}
          )
        `
        break
      }
      case "prayer_categories":
        await sql`
          INSERT INTO prayer_categories (name, description, display_order, is_active, tenant_id)
          VALUES (
            ${name.trim()}, 
            ${description?.trim() || null}, 
            ${displayOrder ? Number.parseInt(displayOrder) : 0},
            ${isActive},
            ${tenantId}
          )
        `
        break
      case "announcement_categories":
        await sql`
          INSERT INTO announcement_categories (name, description, display_order, is_active, tenant_id)
          VALUES (
            ${name.trim()}, 
            ${description?.trim() || null}, 
            ${displayOrder ? Number.parseInt(displayOrder) : 0},
            ${isActive},
            ${tenantId}
          )
        `
        break
      case "event_types":
        await sql`
          INSERT INTO event_types (name, description, display_order, is_active, tenant_id)
          VALUES (
            ${name.trim()}, 
            ${description?.trim() || null}, 
            ${displayOrder ? Number.parseInt(displayOrder) : 0},
            ${isActive},
            ${tenantId}
          )
        `
        break
      case "user_roles":
        // For user roles, set is_system_role to false for custom roles
        await sql`
          INSERT INTO user_roles (name, description, display_order, is_active, is_system_role)
          VALUES (
            ${name.trim()}, 
            ${description?.trim() || null}, 
            ${displayOrder ? Number.parseInt(displayOrder) : 0},
            ${isActive},
            false
          )
        `
        break
      default:
        throw new Error(`Unknown configuration type: ${type}`)
    }

    revalidatePath("/dashboard/settings")
    return { success: true }
  } catch (error: any) {
    console.error(`[ChurchMGT] Error creating ${type}:`, error)
    
    // Handle unique constraint violations
    if (error.message?.includes("unique") || error.message?.includes("duplicate")) {
      return { error: "A configuration with this name already exists" }
    }
    
    return { 
      error: error instanceof Error ? error.message : "Failed to create configuration" 
    }
  }
}

// ============================================================================
// Update Configuration
// ============================================================================

export async function updateConfiguration(
  type: ConfigurationType, 
  id: number, 
  formData: FormData
) {
  try {
    const user = await getCurrentUser()
    if (!user || user.role !== "admin") {
      return { error: "Unauthorized: Only admins can update configurations" }
    }

    const tenantId = user.tenant_id
    if (!tenantId) {
      return { error: "No tenant associated with your account" }
    }

    // Check if it's a system role that shouldn't be modified
    if (type === "user_roles") {
      const existing = await sql`
        SELECT is_system_role FROM user_roles WHERE id = ${id}
      ` as Array<{ is_system_role: boolean }>
      
      if (existing.length > 0 && existing[0].is_system_role) {
        return { error: "System roles cannot be modified" }
      }
    }

    const name = formData.get("name") as string
    const description = formData.get("description") as string
    const displayOrder = formData.get("display_order") as string
    const isActive = formData.get("is_active") === "true"

    if (!name || name.trim().length === 0) {
      return { error: "Name is required" }
    }

    // Handle special fields based on type
    switch (type) {
      case "income_categories":
        await sql`
          UPDATE income_categories
          SET 
            name = ${name.trim()},
            description = ${description?.trim() || null},
            display_order = ${displayOrder ? Number.parseInt(displayOrder) : 0},
            is_active = ${isActive},
            updated_at = NOW()
          WHERE id = ${id} AND tenant_id = ${tenantId}
        `
        break
      case "expense_categories": {
        const budgetLimit = formData.get("budget_limit") as string
        await sql`
          UPDATE expense_categories
          SET 
            name = ${name.trim()},
            description = ${description?.trim() || null},
            display_order = ${displayOrder ? Number.parseInt(displayOrder) : 0},
            is_active = ${isActive},
            budget_limit = ${budgetLimit ? Number.parseFloat(budgetLimit) : null},
            updated_at = NOW()
          WHERE id = ${id} AND tenant_id = ${tenantId}
        `
        break
      }
      case "prayer_categories":
        await sql`
          UPDATE prayer_categories
          SET 
            name = ${name.trim()},
            description = ${description?.trim() || null},
            display_order = ${displayOrder ? Number.parseInt(displayOrder) : 0},
            is_active = ${isActive},
            updated_at = NOW()
          WHERE id = ${id} AND tenant_id = ${tenantId}
        `
        break
      case "announcement_categories":
        await sql`
          UPDATE announcement_categories
          SET 
            name = ${name.trim()},
            description = ${description?.trim() || null},
            display_order = ${displayOrder ? Number.parseInt(displayOrder) : 0},
            is_active = ${isActive},
            updated_at = NOW()
          WHERE id = ${id} AND tenant_id = ${tenantId}
        `
        break
      case "event_types":
        await sql`
          UPDATE event_types
          SET 
            name = ${name.trim()},
            description = ${description?.trim() || null},
            display_order = ${displayOrder ? Number.parseInt(displayOrder) : 0},
            is_active = ${isActive},
            updated_at = NOW()
          WHERE id = ${id} AND tenant_id = ${tenantId}
        `
        break
      case "user_roles":
        await sql`
          UPDATE user_roles
          SET 
            name = ${name.trim()},
            description = ${description?.trim() || null},
            display_order = ${displayOrder ? Number.parseInt(displayOrder) : 0},
            is_active = ${isActive},
            updated_at = NOW()
          WHERE id = ${id}
        `
        break
      default:
        throw new Error(`Unknown configuration type: ${type}`)
    }

    revalidatePath("/dashboard/settings")
    return { success: true }
  } catch (error: any) {
    console.error(`[ChurchMGT] Error updating ${type}:`, error)
    
    // Handle unique constraint violations
    if (error.message?.includes("unique") || error.message?.includes("duplicate")) {
      return { error: "A configuration with this name already exists" }
    }
    
    return { 
      error: error instanceof Error ? error.message : "Failed to update configuration" 
    }
  }
}

// ============================================================================
// Delete Configuration
// ============================================================================

export async function deleteConfiguration(type: ConfigurationType, id: number) {
  try {
    const user = await getCurrentUser()
    if (!user || user.role !== "admin") {
      return { error: "Unauthorized: Only admins can delete configurations" }
    }

    const tenantId = user.tenant_id
    if (!tenantId) {
      return { error: "No tenant associated with your account" }
    }

    // Check if it's a system role that shouldn't be deleted
    if (type === "user_roles") {
      const existing = await sql`
        SELECT is_system_role FROM user_roles WHERE id = ${id}
      ` as Array<{ is_system_role: boolean }>
      
      if (existing.length > 0 && existing[0].is_system_role) {
        return { error: "System roles cannot be deleted" }
      }

      // Check if any users are using this role
      const usersWithRole = await sql`
        SELECT COUNT(*) as count FROM users WHERE role_id = ${id}
      ` as Array<{ count: bigint }>
      
      if (usersWithRole[0].count > 0) {
        return { error: "Cannot delete role that is assigned to users" }
      }
    }

    // Check if configuration is in use
    let inUse = false
    let inUseMessage = ""

    if (type === "income_categories") {
      const result = await sql`
        SELECT COUNT(*) as count FROM income_transactions WHERE category_id = ${id} AND tenant_id = ${tenantId}
      ` as Array<{ count: bigint }>
      inUse = Number(result[0].count) > 0
      inUseMessage = "Cannot delete category that is used in income transactions"
    } else if (type === "expense_categories") {
      const result = await sql`
        SELECT COUNT(*) as count FROM expense_transactions WHERE category_id = ${id} AND tenant_id = ${tenantId}
      ` as Array<{ count: bigint }>
      inUse = Number(result[0].count) > 0
      inUseMessage = "Cannot delete category that is used in expense transactions"
    } else if (type === "prayer_categories") {
      const result = await sql`
        SELECT COUNT(*) as count FROM prayer_requests WHERE category_id = ${id} AND tenant_id = ${tenantId}
      ` as Array<{ count: bigint }>
      inUse = Number(result[0].count) > 0
      inUseMessage = "Cannot delete category that is used in prayer requests"
    } else if (type === "announcement_categories") {
      const result = await sql`
        SELECT COUNT(*) as count FROM announcements WHERE category_id = ${id} AND tenant_id = ${tenantId}
      ` as Array<{ count: bigint }>
      inUse = Number(result[0].count) > 0
      inUseMessage = "Cannot delete category that is used in announcements"
    } else if (type === "event_types") {
      const result = await sql`
        SELECT COUNT(*) as count FROM events WHERE event_type_id = ${id} AND tenant_id = ${tenantId}
      ` as Array<{ count: bigint }>
      inUse = Number(result[0].count) > 0
      inUseMessage = "Cannot delete event type that is used in events"
    }

    if (inUse) {
      return { error: inUseMessage }
    }

    // Delete the configuration
    switch (type) {
      case "income_categories":
        await sql`DELETE FROM income_categories WHERE id = ${id} AND tenant_id = ${tenantId}`
        break
      case "expense_categories":
        await sql`DELETE FROM expense_categories WHERE id = ${id} AND tenant_id = ${tenantId}`
        break
      case "prayer_categories":
        await sql`DELETE FROM prayer_categories WHERE id = ${id} AND tenant_id = ${tenantId}`
        break
      case "announcement_categories":
        await sql`DELETE FROM announcement_categories WHERE id = ${id} AND tenant_id = ${tenantId}`
        break
      case "event_types":
        await sql`DELETE FROM event_types WHERE id = ${id} AND tenant_id = ${tenantId}`
        break
      case "user_roles":
        await sql`DELETE FROM user_roles WHERE id = ${id}`
        break
      default:
        throw new Error(`Unknown configuration type: ${type}`)
    }

    revalidatePath("/dashboard/settings")
    return { success: true }
  } catch (error: any) {
    console.error(`[ChurchMGT] Error deleting ${type}:`, error)
    
    // Handle foreign key constraint violations
    if (error.message?.includes("foreign key") || error.message?.includes("constraint")) {
      return { error: "Cannot delete configuration that is in use" }
    }
    
    return { 
      error: error instanceof Error ? error.message : "Failed to delete configuration" 
    }
  }
}

// ============================================================================
// Toggle Active Status
// ============================================================================

export async function toggleConfigurationStatus(
  type: ConfigurationType, 
  id: number, 
  isActive: boolean
) {
  try {
    const user = await getCurrentUser()
    if (!user || user.role !== "admin") {
      return { error: "Unauthorized: Only admins can update configurations" }
    }

    const tenantId = user.tenant_id
    if (!tenantId) {
      return { error: "No tenant associated with your account" }
    }

    switch (type) {
      case "income_categories":
        await sql`UPDATE income_categories SET is_active = ${isActive}, updated_at = NOW() WHERE id = ${id} AND tenant_id = ${tenantId}`
        break
      case "expense_categories":
        await sql`UPDATE expense_categories SET is_active = ${isActive}, updated_at = NOW() WHERE id = ${id} AND tenant_id = ${tenantId}`
        break
      case "prayer_categories":
        await sql`UPDATE prayer_categories SET is_active = ${isActive}, updated_at = NOW() WHERE id = ${id} AND tenant_id = ${tenantId}`
        break
      case "announcement_categories":
        await sql`UPDATE announcement_categories SET is_active = ${isActive}, updated_at = NOW() WHERE id = ${id} AND tenant_id = ${tenantId}`
        break
      case "event_types":
        await sql`UPDATE event_types SET is_active = ${isActive}, updated_at = NOW() WHERE id = ${id} AND tenant_id = ${tenantId}`
        break
      case "user_roles":
        await sql`UPDATE user_roles SET is_active = ${isActive}, updated_at = NOW() WHERE id = ${id}`
        break
      default:
        throw new Error(`Unknown configuration type: ${type}`)
    }

    revalidatePath("/dashboard/settings")
    return { success: true }
  } catch (error: any) {
    console.error(`[ChurchMGT] Error toggling ${type} status:`, error)
    return { 
      error: error instanceof Error ? error.message : "Failed to update configuration" 
    }
  }
}

