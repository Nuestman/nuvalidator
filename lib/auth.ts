import { sql } from "./db"
import bcrypt from "bcryptjs"
import { cookies } from "next/headers"

export type UserRole = "admin" | "finance_manager" | "treasurer" | "member"

export interface User {
  id: number
  email: string
  full_name: string
  role: UserRole // Deprecated: kept for backward compatibility, use userRoles instead
  is_active: boolean
  tenant_id: number
  userRoles?: string[] // Roles from user_roles table
  is_system_super_user?: boolean // Platform-level super user who bypasses tenant scoping
  avatar_url?: string | null // Profile picture URL (for platform admins, stored in users table)
}

export interface Tenant {
  id: number
  name: string
  subdomain?: string
  is_active: boolean
}

// Generate a random session token
function generateSessionToken(): string {
  return Array.from(crypto.getRandomValues(new Uint8Array(32)))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("")
}

// Hash password with bcrypt
export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10)
}

// Verify password with bcrypt
export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash)
}

// Get tenant for a user
export async function getTenantForUser(userId: number): Promise<number | null> {
  try {
    // Check if user is system super user first
    const userCheck = (await sql`
      SELECT tenant_id, is_system_super_user FROM users WHERE id = ${userId}
      LIMIT 1
    `) as Array<{ tenant_id: number | null; is_system_super_user: boolean | null }>

    if (userCheck.length === 0) {
      console.error(`[NuValidator] User ${userId} not found when fetching tenant`)
      return null
    }
    
    // System super users don't require tenant_id
    const isSystemSuperUser = userCheck[0].is_system_super_user === true
    if (isSystemSuperUser) {
      return userCheck[0].tenant_id // May be null, which is fine for system super users
    }
    
    const tenantId = userCheck[0].tenant_id
    if (!tenantId) {
      console.error(`[NuValidator] User ${userId} has no tenant_id assigned`)
      return null
    }
    
    return tenantId
  } catch (error) {
    console.error("[NuValidator] Error fetching tenant for user:", error)
    console.error("[NuValidator] Error details:", error instanceof Error ? error.stack : String(error))
    return null
  }
}

// Create a session for a user
export async function createSession(userId: number): Promise<string> {
  // Check if user is system super user
  const userCheck = (await sql`
    SELECT is_system_super_user, tenant_id FROM users WHERE id = ${userId} LIMIT 1
  `) as Array<{ is_system_super_user: boolean | null; tenant_id: number | null }>

  if (userCheck.length === 0) {
    throw new Error("User not found")
  }

  const isSystemSuperUser = userCheck[0].is_system_super_user === true
  
  // System super users don't require tenant_id, but regular users do
  let tenantId: number | null = null
  if (!isSystemSuperUser) {
    tenantId = await getTenantForUser(userId)
    if (!tenantId) {
      throw new Error("User must be assigned to a tenant")
    }
  } else {
    // System super users may have a tenant_id for backward compatibility, but it's not required
    tenantId = userCheck[0].tenant_id
  }

  const sessionToken = generateSessionToken()
  const expiresAt = new Date()
  expiresAt.setDate(expiresAt.getDate() + 7) // 7 days

  await sql`
    INSERT INTO sessions (user_id, session_token, expires_at, tenant_id)
    VALUES (${userId}, ${sessionToken}, ${expiresAt}, ${tenantId})
  `

  // Set cookie
  const cookieStore = await cookies()
  
  // Determine secure flag - should be true for HTTPS environments
  // Vercel deployments (production, preview) are always HTTPS, so secure should be true
  // Local development (localhost) can use false, but Vercel always uses HTTPS
  const isSecure = process.env.VERCEL === "1" || 
                   process.env.VERCEL_ENV === "production" ||
                   process.env.VERCEL_ENV === "preview" ||
                   process.env.NODE_ENV === "production"
  
  cookieStore.set("session_token", sessionToken, {
    httpOnly: true,
    secure: isSecure, // true for Vercel (HTTPS), false for localhost
    sameSite: "lax",
    expires: expiresAt,
    path: "/",
  })
  
  console.log(`[NuValidator] Session cookie set for user ${userId}, secure: ${isSecure}, VERCEL_ENV: ${process.env.VERCEL_ENV}, expires: ${expiresAt.toISOString()}`)

  return sessionToken
}

// Get current user from session with tenant_id
export async function getCurrentUser(): Promise<User | null> {
  try {
    const cookieStore = await cookies()
    const sessionToken = cookieStore.get("session_token")?.value

    if (!sessionToken) {
      return null
    }

    // Attempt database query with better error handling
    let result: Array<{
      id: number
      email: string
      full_name: string
      is_active: boolean
      tenant_id: number | null
      email_verified: boolean | null
      is_system_super_user: boolean | null
      avatar_url: string | null
      session_tenant_id: number | null
    }>

    try {
      result = (await sql`
        SELECT u.id, u.email, u.full_name, u.is_active, u.tenant_id, u.email_verified, 
               u.is_system_super_user, u.avatar_url, s.tenant_id as session_tenant_id
        FROM users u
        JOIN sessions s ON u.id = s.user_id
        WHERE s.session_token = ${sessionToken}
          AND s.expires_at > NOW()
          AND u.is_active = true
          AND u.email_verified = true
        LIMIT 1
      `) as Array<{
        id: number
        email: string
        full_name: string
        is_active: boolean
        tenant_id: number | null
        email_verified: boolean | null
        is_system_super_user: boolean | null
        avatar_url: string | null
        session_tenant_id: number | null
      }>
    } catch (dbError: any) {
      // Database connection errors - log but don't throw, just return null
      // This allows pages like login to work even if database is temporarily unavailable
      if (dbError?.message?.includes("fetch failed") || 
          dbError?.message?.includes("ECONNREFUSED") ||
          dbError?.message?.includes("connection") ||
          dbError?.name === "TypeError") {
        // Silently return null for connection errors - expected when DB is unavailable
        return null
      }
      // Re-throw unexpected database errors
      throw dbError
    }

    if (result.length === 0) {
      return null
    }

    const userData = result[0]
    const isSystemSuperUser = userData.is_system_super_user === true
    
    // System super users bypass tenant requirement
    let tenantId: number | null = null
    if (!isSystemSuperUser) {
      tenantId = userData.tenant_id || userData.session_tenant_id
      if (!tenantId) {
        console.error("[NuValidator] User has no tenant_id assigned")
        return null
      }
    } else {
      // System super users may have a tenant_id for backward compatibility, but it's optional
      tenantId = userData.tenant_id || userData.session_tenant_id || 0 // Use 0 as placeholder
    }

    // Get user roles from user_roles table (only if tenant_id exists)
    let userRoles: string[] = []
    if (tenantId && !isSystemSuperUser) {
      const rolesResult = (await sql`
        SELECT r.name
        FROM user_roles ur
        JOIN roles r ON ur.role_id = r.id
        WHERE ur.user_id = ${userData.id} AND ur.tenant_id = ${tenantId}
      `) as Array<{ name: string }>
      userRoles = rolesResult.map(r => r.name)
    } else if (isSystemSuperUser) {
      // System super users have implicit 'system_super_user' role
      userRoles = ['system_super_user']
    }

    // Determine primary role from userRoles for backward compatibility
    const primaryRole: UserRole = userRoles.length > 0 
      ? (userRoles[0] as UserRole) 
      : (isSystemSuperUser ? 'admin' : 'member')

    return {
      id: userData.id,
      email: userData.email,
      full_name: userData.full_name,
      role: primaryRole, // Derived from userRoles for backward compatibility
      is_active: userData.is_active,
      tenant_id: tenantId || 0, // Use 0 for system super users
      userRoles: userRoles,
      is_system_super_user: isSystemSuperUser,
      avatar_url: userData.avatar_url || null,
    } as User
  } catch (error: any) {
    // Only log non-connection errors - connection errors are expected and handled above
    if (!error?.message?.includes("fetch failed") && 
        !error?.message?.includes("ECONNREFUSED") &&
        !error?.message?.includes("connection") &&
        error?.name !== "TypeError") {
      console.error("[NuValidator] Error fetching current user:", error)
    }
    return null
  }
}

// Get current tenant from session
export async function getCurrentTenant(): Promise<Tenant | null> {
  try {
    const user = await getCurrentUser()
    if (!user || !user.tenant_id) {
      return null
    }

    const result = (await sql`
      SELECT id, name, subdomain, is_active
      FROM tenants
      WHERE id = ${user.tenant_id} AND is_active = true
      LIMIT 1
    `) as Array<{
      id: number
      name: string
      subdomain: string | null
      is_active: boolean
    }>

    if (result.length === 0) {
      return null
    }

    return {
      id: result[0].id,
      name: result[0].name,
      subdomain: result[0].subdomain || undefined,
      is_active: result[0].is_active,
    }
  } catch (error) {
    console.error("[NuValidator] Error fetching current tenant:", error)
    return null
  }
}

// Log out user
export async function logout(): Promise<void> {
  const cookieStore = await cookies()
  const sessionToken = cookieStore.get("session_token")?.value

  if (sessionToken) {
    await sql`
      DELETE FROM sessions
      WHERE session_token = ${sessionToken}
    `
  }

  cookieStore.delete("session_token")
}

// Check if user has required role (tenant-aware, synchronous)
// Uses userRoles loaded by getCurrentUser() for tenant-aware role checking
export function hasRole(user: User | null, roles: UserRole[]): boolean {
  if (!user) {
    return false
  }

  // Use userRoles from user_roles table if available (preferred method)
  if (user.userRoles && user.userRoles.length > 0) {
    return user.userRoles.some(role => roles.includes(role as UserRole))
  }

  // Fallback to legacy role field for backward compatibility
  return roles.includes(user.role)
}

// Alias for hasRole (kept for backward compatibility, use hasRole instead)
export const hasRoleSync = hasRole

// Create audit log entry (tenant-aware)
export async function createAuditLog(
  userId: number,
  action: string,
  tableName: string,
  recordId: number | null,
  oldValues: Record<string, any> | null,
  newValues: Record<string, any> | null,
  ipAddress?: string,
  userAgent?: string,
  tenantId?: number,
): Promise<void> {
  // Get tenant_id from user if not provided
  let finalTenantId = tenantId
  if (!finalTenantId) {
    finalTenantId = (await getTenantForUser(userId)) ?? undefined
  }

  await sql`
    INSERT INTO audit_logs (
      user_id, action, table_name, record_id,
      old_values, new_values, ip_address, user_agent, tenant_id
    )
    VALUES (
      ${userId}, ${action}, ${tableName}, ${recordId},
      ${oldValues ? JSON.stringify(oldValues) : null},
      ${newValues ? JSON.stringify(newValues) : null},
      ${ipAddress || null}, ${userAgent || null}, ${finalTenantId}
    )
  `
}

// Require system super user (throws if not a system super user)
export async function requireSystemSuperUser(): Promise<User> {
  const user = await getCurrentUser()
  if (!user || !user.is_system_super_user) {
    throw new Error("Access denied: System super user privileges required")
  }
  return user
}

// Check if user is system super user
export async function isSystemSuperUser(): Promise<boolean> {
  const user = await getCurrentUser()
  return user?.is_system_super_user === true
}

// Create platform audit log entry (for system-level actions)
export async function createPlatformAuditLog(
  systemUserId: number,
  action: string,
  targetType: string,
  targetId: number | null,
  oldValues: Record<string, any> | null,
  newValues: Record<string, any> | null,
  ipAddress?: string,
  userAgent?: string,
): Promise<void> {
  await sql`
    INSERT INTO platform_audit_logs (
      system_user_id, action, target_type, target_id,
      old_values, new_values, ip_address, user_agent
    )
    VALUES (
      ${systemUserId}, ${action}, ${targetType}, ${targetId},
      ${oldValues ? JSON.stringify(oldValues) : null},
      ${newValues ? JSON.stringify(newValues) : null},
      ${ipAddress || null}, ${userAgent || null}
    )
  `
}
