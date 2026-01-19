"use server"

import { sql } from "@/lib/db"
import { requireSystemSuperUser, createPlatformAuditLog } from "@/lib/auth"
import { revalidatePath } from "next/cache"
import { headers } from "next/headers"

// Get IP address and user agent for audit logging
async function getRequestMetadata() {
  const headersList = await headers()
  const ipAddress = headersList.get("x-forwarded-for") || headersList.get("x-real-ip") || "unknown"
  const userAgent = headersList.get("user-agent") || "unknown"
  return { ipAddress, userAgent }
}

// Helper function to notify tenant admin users
async function notifyTenantAdmins(
  tenantId: number,
  notificationType: string,
  variables: Record<string, any>,
  priority: "low" | "normal" | "high" | "urgent" = "high"
) {
  try {
    // Get all admin users for this tenant
    const adminUsers = await sql`
      SELECT u.id, u.email, u.full_name
      FROM users u
      JOIN user_roles ur ON u.id = ur.user_id
      JOIN roles r ON ur.role_id = r.id
      WHERE ur.tenant_id = ${tenantId} AND r.name = 'admin' AND u.is_active = true
    ` as Array<{
      id: number
      email: string
      full_name: string
    }>

    if (adminUsers.length === 0) {
      console.log(`[Platform] No admin users found for tenant ${tenantId} to notify`)
      return
    }

    // Get tenant name for variables
    const tenantResult = await sql`
      SELECT name FROM tenants WHERE id = ${tenantId} LIMIT 1
    ` as Array<{ name: string }>
    const tenantName = tenantResult[0]?.name || "Your Organization"

    // Send notification to each admin user
    const { sendNotification } = await import("@/lib/notifications")
    for (const admin of adminUsers) {
      await sendNotification({
        notification_type: notificationType,
        user_id: admin.id,
        tenant_id: tenantId,
        variables: {
          ...variables,
          full_name: admin.full_name,
          tenant_name: tenantName,
        },
        channels: ["email", "in_app"],
        priority,
      })
    }

    console.log(`[Platform] Sent ${notificationType} notifications to ${adminUsers.length} admin(s) for tenant ${tenantId}`)
  } catch (error) {
    // Log but don't fail the action if notification fails
    console.error(`[Platform] Error sending ${notificationType} notifications for tenant ${tenantId}:`, error)
  }
}

// Get all tenants (for platform admin)
export async function getAllTenants(filters?: {
  search?: string
  approval_status?: string
  is_active?: string
  plan_type?: string
}) {
  const systemUser = await requireSystemSuperUser()

  const searchPattern = filters?.search ? `%${filters.search}%` : null
  const isActive = filters?.is_active !== undefined ? filters.is_active === "true" : null

  const tenants = await sql`
    SELECT 
      t.id,
      t.name,
      t.subdomain,
      t.is_active,
      t.approval_status,
      t.organization_type,
      t.plan_type,
      t.subscription_status,
      t.trial_ends_at,
      t.created_at,
      t.updated_at,
      t.approved_by,
      t.approved_at,
      t.rejection_reason,
      t.deleted_at,
      COUNT(DISTINCT u.id) as user_count,
      COUNT(DISTINCT CASE WHEN u.is_active = true THEN u.id END) as active_user_count
    FROM tenants t
    LEFT JOIN users u ON u.tenant_id = t.id
    WHERE t.deleted_at IS NULL
      ${searchPattern ? sql`AND (t.name ILIKE ${searchPattern} OR t.organization_type ILIKE ${searchPattern})` : sql``}
      ${filters?.approval_status ? sql`AND t.approval_status = ${filters.approval_status}` : sql``}
      ${isActive !== null ? sql`AND t.is_active = ${isActive}` : sql``}
      ${filters?.plan_type ? sql`AND t.plan_type = ${filters.plan_type}` : sql``}
    GROUP BY t.id
    ORDER BY t.created_at DESC
  ` as Array<{
    id: number
    name: string
    subdomain: string | null
    is_active: boolean
    approval_status: string | null
    organization_type: string | null
    plan_type: string | null
    subscription_status: string | null
    trial_ends_at: Date | null
    created_at: Date
    updated_at: Date
    approved_by: number | null
    approved_at: Date | null
    rejection_reason: string | null
    deleted_at: Date | null
    user_count: number
    active_user_count: number
  }>

  return tenants
}

// Get tenant details by ID
export async function getTenantById(tenantId: number) {
  const systemUser = await requireSystemSuperUser()

  const tenant = await sql`
    SELECT 
      t.*,
      COUNT(DISTINCT u.id) as user_count,
      COUNT(DISTINCT CASE WHEN u.is_active = true THEN u.id END) as active_user_count,
      u_admin.id as admin_user_id,
      u_admin.email as admin_user_email,
      u_admin.full_name as admin_user_name
    FROM tenants t
    LEFT JOIN users u ON u.tenant_id = t.id
    LEFT JOIN users u_admin ON u_admin.tenant_id = t.id 
      AND u_admin.id IN (
        SELECT ur.user_id 
        FROM user_roles ur 
        JOIN roles r ON ur.role_id = r.id 
        WHERE ur.tenant_id = t.id AND r.name = 'admin' 
        LIMIT 1
      )
    WHERE t.id = ${tenantId} AND t.deleted_at IS NULL
    GROUP BY t.id, u_admin.id, u_admin.email, u_admin.full_name
    LIMIT 1
  ` as Array<{
    id: number
    name: string
    subdomain: string | null
    is_active: boolean
    approval_status: string | null
    organization_type: string | null
    plan_type: string | null
    subscription_status: string | null
    trial_ends_at: Date | null
    created_at: Date
    updated_at: Date
    approved_by: number | null
    approved_at: Date | null
    rejection_reason: string | null
    deleted_at: Date | null
    settings: any
    user_count: number
    active_user_count: number
    admin_user_id: number | null
    admin_user_email: string | null
    admin_user_name: string | null
  }>

  if (tenant.length === 0) {
    return { error: "Tenant not found", code: "NOT_FOUND" }
  }

  // Get all admin users for this tenant
  const adminUsers = await sql`
    SELECT u.id, u.email, u.full_name, u.is_active, u.email_verified
    FROM users u
    JOIN user_roles ur ON u.id = ur.user_id
    JOIN roles r ON ur.role_id = r.id
    WHERE ur.tenant_id = ${tenantId} AND r.name = 'admin'
    ORDER BY u.created_at ASC
  ` as Array<{
    id: number
    email: string
    full_name: string
    is_active: boolean
    email_verified: boolean | null
  }>

  return { ...tenant[0], admin_users: adminUsers }
}

// Get all users for a tenant (for platform admin)
export async function getTenantUsers(tenantId: number) {
  const systemUser = await requireSystemSuperUser()

  const users = await sql`
    SELECT 
      u.id,
      u.email,
      u.full_name,
      u.is_active,
      u.email_verified,
      u.created_at,
      u.last_login,
      COALESCE(
        (SELECT string_agg(r.name, ', ' ORDER BY r.name)
         FROM user_roles ur
         JOIN roles r ON ur.role_id = r.id
         WHERE ur.user_id = u.id AND ur.tenant_id = ${tenantId}),
        'member'
      ) as roles
    FROM users u
    WHERE u.tenant_id = ${tenantId}
    ORDER BY u.created_at DESC
  ` as Array<{
    id: number
    email: string
    full_name: string
    is_active: boolean
    email_verified: boolean | null
    created_at: Date
    last_login: Date | null
    roles: string
  }>

  return users
}

// Approve tenant
export async function approveTenant(tenantId: number) {
  const systemUser = await requireSystemSuperUser()
  const { ipAddress, userAgent } = await getRequestMetadata()

  // Get current tenant state
  const currentTenant = await sql`
    SELECT * FROM tenants WHERE id = ${tenantId} AND deleted_at IS NULL
  ` as Array<any>

  if (currentTenant.length === 0) {
    return { error: "Tenant not found", code: "NOT_FOUND" }
  }

  const oldValues = { ...currentTenant[0] }

  // Update tenant
  await sql`
    UPDATE tenants
    SET approval_status = 'approved',
        is_active = true,
        approved_by = ${systemUser.id},
        approved_at = NOW(),
        rejection_reason = NULL,
        updated_at = NOW()
    WHERE id = ${tenantId}
  `

  const newValues = {
    approval_status: 'approved',
    is_active: true,
    approved_by: systemUser.id,
    approved_at: new Date(),
    rejection_reason: null,
  }

  // Log platform audit
  await createPlatformAuditLog(
    systemUser.id,
    "TENANT_APPROVED",
    "tenant",
    tenantId,
    oldValues,
    newValues,
    ipAddress,
    userAgent
  )

  // Notify tenant admins
  await notifyTenantAdmins(
    tenantId,
    "tenant_approved",
    {
      tenant_name: currentTenant[0].name,
      approved_by: systemUser.full_name || systemUser.email,
      approved_at: new Date().toLocaleString(),
    },
    "high"
  )

  revalidatePath("/platform/tenants")
  revalidatePath(`/platform/tenants/${tenantId}`)
  return { success: true }
}

// Reject tenant
export async function rejectTenant(tenantId: number, reason?: string) {
  const systemUser = await requireSystemSuperUser()
  const { ipAddress, userAgent } = await getRequestMetadata()

  // Get current tenant state
  const currentTenant = await sql`
    SELECT * FROM tenants WHERE id = ${tenantId} AND deleted_at IS NULL
  ` as Array<any>

  if (currentTenant.length === 0) {
    return { error: "Tenant not found", code: "NOT_FOUND" }
  }

  const oldValues = { ...currentTenant[0] }

  // Update tenant
  await sql`
    UPDATE tenants
    SET approval_status = 'rejected',
        is_active = false,
        rejection_reason = ${reason || null},
        updated_at = NOW()
    WHERE id = ${tenantId}
  `

  const newValues = {
    approval_status: 'rejected',
    is_active: false,
    rejection_reason: reason || null,
  }

  // Log platform audit
  await createPlatformAuditLog(
    systemUser.id,
    "TENANT_REJECTED",
    "tenant",
    tenantId,
    oldValues,
    newValues,
    ipAddress,
    userAgent
  )

  // Notify tenant admins
  await notifyTenantAdmins(
    tenantId,
    "tenant_rejected",
    {
      tenant_name: currentTenant[0].name,
      rejection_reason: reason || "No reason provided",
      rejected_by: systemUser.full_name || systemUser.email,
    },
    "high"
  )

  revalidatePath("/platform/tenants")
  revalidatePath(`/platform/tenants/${tenantId}`)
  return { success: true }
}

// Activate tenant
export async function activateTenant(tenantId: number) {
  const systemUser = await requireSystemSuperUser()
  const { ipAddress, userAgent } = await getRequestMetadata()

  // Get current tenant state
  const currentTenant = await sql`
    SELECT * FROM tenants WHERE id = ${tenantId} AND deleted_at IS NULL
  ` as Array<any>

  if (currentTenant.length === 0) {
    return { error: "Tenant not found", code: "NOT_FOUND" }
  }

  const oldValues = { is_active: currentTenant[0].is_active }

  // Update tenant
  await sql`
    UPDATE tenants
    SET is_active = true,
        updated_at = NOW()
    WHERE id = ${tenantId}
  `

  const newValues = { is_active: true }

  // Log platform audit
  await createPlatformAuditLog(
    systemUser.id,
    "TENANT_ACTIVATED",
    "tenant",
    tenantId,
    oldValues,
    newValues,
    ipAddress,
    userAgent
  )

  // Notify tenant admins
  await notifyTenantAdmins(
    tenantId,
    "tenant_activated",
    {
      tenant_name: currentTenant[0].name,
      activated_by: systemUser.full_name || systemUser.email,
    },
    "high"
  )

  revalidatePath("/platform/tenants")
  revalidatePath(`/platform/tenants/${tenantId}`)
  return { success: true }
}

// Deactivate tenant
export async function deactivateTenant(tenantId: number) {
  const systemUser = await requireSystemSuperUser()
  const { ipAddress, userAgent } = await getRequestMetadata()

  // Get current tenant state
  const currentTenant = await sql`
    SELECT * FROM tenants WHERE id = ${tenantId} AND deleted_at IS NULL
  ` as Array<any>

  if (currentTenant.length === 0) {
    return { error: "Tenant not found", code: "NOT_FOUND" }
  }

  const oldValues = { is_active: currentTenant[0].is_active }

  // Update tenant
  await sql`
    UPDATE tenants
    SET is_active = false,
        updated_at = NOW()
    WHERE id = ${tenantId}
  `

  const newValues = { is_active: false }

  // Log platform audit
  await createPlatformAuditLog(
    systemUser.id,
    "TENANT_DEACTIVATED",
    "tenant",
    tenantId,
    oldValues,
    newValues,
    ipAddress,
    userAgent
  )

  // Notify tenant admins
  await notifyTenantAdmins(
    tenantId,
    "tenant_deactivated",
    {
      tenant_name: currentTenant[0].name,
      deactivated_by: systemUser.full_name || systemUser.email,
      deactivation_reason: "Your organization account has been deactivated by a platform administrator. Please contact support for assistance.",
    },
    "urgent"
  )

  revalidatePath("/platform/tenants")
  revalidatePath(`/platform/tenants/${tenantId}`)
  return { success: true }
}

// Update tenant SaaS metadata
export async function updateTenantMetadata(
  tenantId: number,
  metadata: {
    plan_type?: string | null
    subscription_status?: string | null
    trial_ends_at?: Date | null
    organization_type?: string | null
    subdomain?: string | null
  }
) {
  const systemUser = await requireSystemSuperUser()
  const { ipAddress, userAgent } = await getRequestMetadata()

  // Get current tenant state
  const currentTenant = await sql`
    SELECT plan_type, subscription_status, trial_ends_at, organization_type, subdomain
    FROM tenants WHERE id = ${tenantId} AND deleted_at IS NULL
  ` as Array<{
    plan_type: string | null
    subscription_status: string | null
    trial_ends_at: Date | null
    organization_type: string | null
    subdomain: string | null
  }>

  if (currentTenant.length === 0) {
    return { error: "Tenant not found", code: "NOT_FOUND" }
  }

  const oldValues = { ...currentTenant[0] }

  if (metadata.plan_type === undefined && metadata.subscription_status === undefined && 
      metadata.trial_ends_at === undefined && metadata.organization_type === undefined &&
      metadata.subdomain === undefined) {
    return { error: "No fields to update", code: "VALIDATION_ERROR" }
  }

  // Validate subdomain format if provided
  if (metadata.subdomain !== undefined && metadata.subdomain !== null && metadata.subdomain.trim() !== "") {
    const subdomain = metadata.subdomain.trim().toLowerCase()
    // Subdomain validation: alphanumeric and hyphens only, 3-63 characters
    if (!/^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?$/.test(subdomain)) {
      return { error: "Subdomain must be 3-63 characters, alphanumeric with hyphens only", code: "VALIDATION_ERROR" }
    }
    
    // Check for uniqueness (excluding current tenant)
    const existing = await sql`
      SELECT id FROM tenants WHERE subdomain = ${subdomain} AND id != ${tenantId} AND deleted_at IS NULL
    ` as Array<{ id: number }>
    
    if (existing.length > 0) {
      return { error: "Subdomain already in use", code: "VALIDATION_ERROR" }
    }
  }

  // Update fields individually (PostgreSQL will optimize this)
  if (metadata.plan_type !== undefined) {
    await sql`UPDATE tenants SET plan_type = ${metadata.plan_type}, updated_at = NOW() WHERE id = ${tenantId}`
  }
  if (metadata.subscription_status !== undefined) {
    await sql`UPDATE tenants SET subscription_status = ${metadata.subscription_status}, updated_at = NOW() WHERE id = ${tenantId}`
  }
  if (metadata.trial_ends_at !== undefined) {
    await sql`UPDATE tenants SET trial_ends_at = ${metadata.trial_ends_at}, updated_at = NOW() WHERE id = ${tenantId}`
  }
  if (metadata.organization_type !== undefined) {
    await sql`UPDATE tenants SET organization_type = ${metadata.organization_type}, updated_at = NOW() WHERE id = ${tenantId}`
  }
  if (metadata.subdomain !== undefined) {
    const subdomainValue = metadata.subdomain && metadata.subdomain.trim() !== "" 
      ? metadata.subdomain.trim().toLowerCase() 
      : null
    await sql`UPDATE tenants SET subdomain = ${subdomainValue}, updated_at = NOW() WHERE id = ${tenantId}`
  }

  const newValues = { ...oldValues, ...metadata }

  // Log platform audit
  await createPlatformAuditLog(
    systemUser.id,
    "TENANT_METADATA_UPDATED",
    "tenant",
    tenantId,
    oldValues,
    newValues,
    ipAddress,
    userAgent
  )

  // Get tenant name for notification
  const tenantResult = await sql`
    SELECT name FROM tenants WHERE id = ${tenantId} LIMIT 1
  ` as Array<{ name: string }>
  const tenantName = tenantResult[0]?.name || "Your Organization"

  // Notify tenant admins about significant metadata changes
  const significantChanges: string[] = []
  if (metadata.plan_type !== undefined && metadata.plan_type !== oldValues.plan_type) {
    significantChanges.push(`Plan type: ${oldValues.plan_type || "None"} → ${metadata.plan_type || "None"}`)
  }
  if (metadata.subscription_status !== undefined && metadata.subscription_status !== oldValues.subscription_status) {
    significantChanges.push(`Subscription status: ${oldValues.subscription_status || "None"} → ${metadata.subscription_status || "None"}`)
  }
  if (metadata.subdomain !== undefined && metadata.subdomain !== oldValues.subdomain) {
    significantChanges.push(`Subdomain: ${oldValues.subdomain || "None"} → ${metadata.subdomain || "None"}`)
  }

  if (significantChanges.length > 0) {
    await notifyTenantAdmins(
      tenantId,
      "tenant_metadata_updated",
      {
        tenant_name: tenantName,
        changes: significantChanges.join(", "),
        updated_by: systemUser.full_name || systemUser.email,
      },
      "normal"
    )
  }

  revalidatePath("/platform/tenants")
  revalidatePath(`/platform/tenants/${tenantId}`)
  return { success: true }
}

// Soft delete tenant
export async function deleteTenant(tenantId: number) {
  const systemUser = await requireSystemSuperUser()
  const { ipAddress, userAgent } = await getRequestMetadata()

  // Get current tenant state
  const currentTenant = await sql`
    SELECT * FROM tenants WHERE id = ${tenantId} AND deleted_at IS NULL
  ` as Array<any>

  if (currentTenant.length === 0) {
    return { error: "Tenant not found", code: "NOT_FOUND" }
  }

  const oldValues = { deleted_at: currentTenant[0].deleted_at }

  // Soft delete tenant
  await sql`
    UPDATE tenants
    SET deleted_at = NOW(),
        is_active = false,
        updated_at = NOW()
    WHERE id = ${tenantId}
  `

  const newValues = { deleted_at: new Date(), is_active: false }

  // Log platform audit
  await createPlatformAuditLog(
    systemUser.id,
    "TENANT_DELETED",
    "tenant",
    tenantId,
    oldValues,
    newValues,
    ipAddress,
    userAgent
  )

  // Notify tenant admins before deletion (they may still be able to access briefly)
  await notifyTenantAdmins(
    tenantId,
    "tenant_deleted",
    {
      tenant_name: currentTenant[0].name,
      deleted_by: systemUser.full_name || systemUser.email,
      deletion_reason: "Your organization account has been deleted by a platform administrator. All data associated with your account will be permanently removed.",
    },
    "urgent"
  )

  revalidatePath("/platform/tenants")
  return { success: true }
}

// Create platform admin user
export async function createPlatformAdmin(data: {
  email: string
  full_name: string
  password: string
}) {
  const systemUser = await requireSystemSuperUser()
  const { ipAddress, userAgent } = await getRequestMetadata()

  // Validate input
  if (!data.email || !data.full_name || !data.password) {
    return { error: "All fields are required", code: "VALIDATION_ERROR" }
  }

  // Validate email format
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  if (!emailRegex.test(data.email)) {
    return { error: "Invalid email format", code: "VALIDATION_ERROR" }
  }

  // Validate password length
  if (data.password.length < 8) {
    return { error: "Password must be at least 8 characters long", code: "VALIDATION_ERROR" }
  }

  try {
    // Check if email already exists
    const existing = await sql`
      SELECT id FROM users WHERE email = ${data.email} LIMIT 1
    ` as Array<{ id: number }>

    if (existing.length > 0) {
      return { error: "An account with this email already exists", code: "EMAIL_EXISTS" }
    }

    // Hash password
    const { hashPassword } = await import("@/lib/auth")
    const passwordHash = await hashPassword(data.password)

    // Create platform admin user
    // Note: Platform admins don't need tenant_id, but we'll set it to NULL
    const newUser = await sql`
      INSERT INTO users (
        email, 
        password_hash, 
        full_name, 
        role, 
        is_active, 
        email_verified, 
        is_system_super_user,
        tenant_id
      )
      VALUES (
        ${data.email.trim()}, 
        ${passwordHash}, 
        ${data.full_name.trim()}, 
        'admin', 
        true, 
        true, 
        true,
        NULL
      )
      RETURNING id, email, full_name
    ` as Array<{ id: number; email: string; full_name: string }>

    if (newUser.length === 0) {
      return { error: "Failed to create platform admin", code: "CREATE_ERROR" }
    }

    const createdUser = newUser[0]

    // Log platform audit
    await createPlatformAuditLog(
      systemUser.id,
      "PLATFORM_ADMIN_CREATED",
      "user",
      createdUser.id,
      null,
      {
        email: createdUser.email,
        full_name: createdUser.full_name,
        is_system_super_user: true,
      },
      ipAddress,
      userAgent
    )

    revalidatePath("/platform/admin-users")
    return { success: true, user: createdUser }
  } catch (error) {
    console.error("[Platform] Error creating platform admin:", error)
    return {
      error: error instanceof Error ? error.message : "Failed to create platform admin",
      code: "ERROR",
    }
  }
}

// Get all platform admin users
export async function getPlatformAdmins() {
  const systemUser = await requireSystemSuperUser()

  const admins = await sql`
    SELECT 
      id,
      email,
      full_name,
      is_active,
      email_verified,
      created_at,
      last_login
    FROM users
    WHERE is_system_super_user = true
    ORDER BY created_at DESC
  ` as Array<{
    id: number
    email: string
    full_name: string
    is_active: boolean
    email_verified: boolean | null
    created_at: Date
    last_login: Date | null
  }>

  return admins
}

// Get platform audit logs
export async function getPlatformAuditLogs(limit = 100, offset = 0) {
  const systemUser = await requireSystemSuperUser()

  const logs = await sql`
    SELECT 
      pal.*,
      u.email as system_user_email,
      u.full_name as system_user_name
    FROM platform_audit_logs pal
    LEFT JOIN users u ON pal.system_user_id = u.id
    ORDER BY pal.created_at DESC
    LIMIT ${limit}
    OFFSET ${offset}
  ` as Array<{
    id: number
    system_user_id: number
    action: string
    target_type: string
    target_id: number | null
    old_values: any
    new_values: any
    ip_address: string | null
    user_agent: string | null
    created_at: Date
    system_user_email: string | null
    system_user_name: string | null
  }>

  const total = await sql`
    SELECT COUNT(*) as count FROM platform_audit_logs
  ` as Array<{ count: number }>

  return {
    logs,
    total: total[0]?.count || 0,
  }
}

