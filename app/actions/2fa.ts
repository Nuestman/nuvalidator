"use server"

import { sql } from "@/lib/db"
import { getCurrentUser, requireSystemSuperUser } from "@/lib/auth"
import { generate2FASecret, verify2FAToken, verifyBackupCode, enable2FA, disable2FA, get2FASecret, is2FARequired } from "@/lib/2fa"
import { revalidatePath } from "next/cache"

/**
 * Generate 2FA setup (secret, QR code, backup codes)
 */
export async function setup2FA() {
  const user = await getCurrentUser()
  if (!user) {
    return { error: "Unauthorized" }
  }

  try {
    const setup = await generate2FASecret(user.id, user.email, "ChurchMGT")
    return { success: true, ...setup }
  } catch (error) {
    console.error("[2FA] Error setting up 2FA:", error)
    return { error: "Failed to generate 2FA setup" }
  }
}

/**
 * Verify 2FA token during setup
 */
export async function verify2FASetup(token: string) {
  const user = await getCurrentUser()
  if (!user) {
    return { error: "Unauthorized" }
  }

  try {
    const secret = await get2FASecret(user.id)
    if (!secret) {
      return { error: "2FA setup not found. Please start setup again." }
    }

    const isValid = verify2FAToken(secret, token)
    if (!isValid) {
      return { error: "Invalid verification code. Please try again." }
    }

    await enable2FA(user.id)
    
    // Send notification about 2FA being enabled
    try {
      // Only send notification if user has a tenant (not platform admin)
      if (user.tenant_id) {
        const { sendNotification } = await import("@/lib/notifications")
        await sendNotification({
          notification_type: "2fa_enabled",
          user_id: user.id,
          tenant_id: user.tenant_id,
          variables: {
            full_name: user.full_name,
          },
          channels: ["email", "in_app"],
          priority: "high",
        })
      }
    } catch (notificationError) {
      // Log but don't fail 2FA setup if notification fails
      console.error("[2FA] Error sending 2FA enabled notification:", notificationError)
    }
    
    revalidatePath("/dashboard/settings")
    revalidatePath("/platform/settings")
    return { success: true }
  } catch (error) {
    console.error("[2FA] Error verifying 2FA setup:", error)
    return { error: "Failed to verify 2FA setup" }
  }
}

/**
 * Verify 2FA token during login
 */
export async function verify2FALogin(userId: number, token: string): Promise<{ success: boolean; error?: string }> {
  try {
    console.log("[2FA] Verifying 2FA login for user:", userId, "token length:", token?.length)
    
    if (!token || token.length < 6) {
      return { success: false, error: "Invalid verification code format" }
    }

    const result = await sql`
      SELECT two_factor_secret, two_factor_enabled
      FROM users
      WHERE id = ${userId}
      LIMIT 1
    ` as Array<{ two_factor_secret: string | null; two_factor_enabled: boolean | null }>

    if (result.length === 0) {
      console.error("[2FA] User not found:", userId)
      return { success: false, error: "User not found" }
    }

    const user = result[0]
    console.log("[2FA] User 2FA status:", {
      enabled: user.two_factor_enabled,
      hasSecret: !!user.two_factor_secret
    })

    if (!user.two_factor_enabled || !user.two_factor_secret) {
      console.error("[2FA] 2FA not properly enabled for user:", userId)
      return { success: false, error: "2FA is not enabled for this account" }
    }

    // Try TOTP token first
    try {
      const isValidToken = verify2FAToken(user.two_factor_secret, token)
      console.log("[2FA] TOTP token verification result:", isValidToken)
      if (isValidToken) {
        return { success: true }
      }
    } catch (tokenError) {
      console.error("[2FA] Error verifying TOTP token:", tokenError)
      // Continue to try backup code
    }

    // Try backup code
    try {
      const isValidBackup = await verifyBackupCode(userId, token)
      console.log("[2FA] Backup code verification result:", isValidBackup)
      if (isValidBackup) {
        return { success: true }
      }
    } catch (backupError) {
      console.error("[2FA] Error verifying backup code:", backupError)
    }

    return { success: false, error: "Invalid verification code" }
  } catch (error) {
    console.error("[2FA] Error verifying 2FA login:", error)
    console.error("[2FA] Error details:", error instanceof Error ? error.stack : String(error))
    return { success: false, error: error instanceof Error ? error.message : "Failed to verify 2FA code" }
  }
}

/**
 * Disable 2FA for current user
 */
export async function disable2FAForUser() {
  const user = await getCurrentUser()
  if (!user) {
    return { error: "Unauthorized" }
  }

  try {
    await disable2FA(user.id)
    
    // Send notification about 2FA being disabled
    try {
      // Only send notification if user has a tenant (not platform admin)
      if (user.tenant_id) {
        const { sendNotification } = await import("@/lib/notifications")
        await sendNotification({
          notification_type: "2fa_disabled",
          user_id: user.id,
          tenant_id: user.tenant_id,
          variables: {
            full_name: user.full_name,
          },
          channels: ["email", "in_app"],
          priority: "high",
        })
      }
    } catch (notificationError) {
      // Log but don't fail 2FA disable if notification fails
      console.error("[2FA] Error sending 2FA disabled notification:", notificationError)
    }
    
    revalidatePath("/dashboard/settings")
    revalidatePath("/platform/settings")
    return { success: true }
  } catch (error) {
    console.error("[2FA] Error disabling 2FA:", error)
    return { error: "Failed to disable 2FA" }
  }
}

/**
 * Update tenant 2FA requirement
 */
export async function updateTenant2FARequirement(tenantId: number, require2FA: boolean) {
  const systemUser = await requireSystemSuperUser()

  try {
    // Get current tenant state
    const currentTenant = await sql`
      SELECT name, require_2fa FROM tenants WHERE id = ${tenantId} AND deleted_at IS NULL
    ` as Array<{ name: string; require_2fa: boolean | null }>

    if (currentTenant.length === 0) {
      return { error: "Tenant not found", code: "NOT_FOUND" }
    }

    await sql`
      UPDATE tenants
      SET require_2fa = ${require2FA}
      WHERE id = ${tenantId}
    `

    // Notify tenant admins about 2FA requirement change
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

      if (adminUsers.length > 0) {
        const { sendNotification } = await import("@/lib/notifications")
        for (const admin of adminUsers) {
          await sendNotification({
            notification_type: "tenant_2fa_requirement_changed",
            user_id: admin.id,
            tenant_id: tenantId,
            variables: {
              full_name: admin.full_name,
              tenant_name: currentTenant[0].name,
              require_2fa: require2FA ? "enabled" : "disabled",
              requirement_status: require2FA 
                ? "Two-factor authentication is now required for all users in your organization. All users will need to set up 2FA on their next login."
                : "Two-factor authentication requirement has been removed for your organization. Users can still enable 2FA optionally.",
              updated_by: systemUser.full_name || systemUser.email,
            },
            channels: ["email", "in_app"],
            priority: "high",
          })
        }
        console.log(`[2FA] Sent 2FA requirement change notifications to ${adminUsers.length} admin(s) for tenant ${tenantId}`)
      }
    } catch (notificationError) {
      // Log but don't fail the action if notification fails
      console.error("[2FA] Error sending 2FA requirement change notifications:", notificationError)
    }

    revalidatePath("/platform/tenants")
    revalidatePath(`/platform/tenants/${tenantId}`)
    return { success: true }
  } catch (error) {
    console.error("[2FA] Error updating tenant 2FA requirement:", error)
    return { error: "Failed to update 2FA requirement" }
  }
}

/**
 * Get user's 2FA status
 */
export async function get2FAStatus() {
  const user = await getCurrentUser()
  if (!user) {
    return { error: "Unauthorized" }
  }

  try {
    const result = await sql`
      SELECT 
        two_factor_enabled,
        two_factor_backup_codes
      FROM users
      WHERE id = ${user.id}
      LIMIT 1
    ` as Array<{
      two_factor_enabled: boolean | null
      two_factor_backup_codes: string | null
    }>

    if (result.length === 0) {
      return { error: "User not found" }
    }

    const data = result[0]
    const backupCodes = data.two_factor_backup_codes ? JSON.parse(data.two_factor_backup_codes) : []
    
    // 2FA is optional for all users - only required if tenant setting is enabled
    const isRequired = await is2FARequired(user.id, user.role, user.tenant_id || null, user.is_system_super_user || false)

    return {
      success: true,
      enabled: data.two_factor_enabled === true,
      verified: data.two_factor_enabled === true, // If enabled, consider it verified
      backupCodesCount: backupCodes.length,
      isRequired,
    }
  } catch (error) {
    console.error("[2FA] Error getting 2FA status:", error)
    return { error: "Failed to get 2FA status" }
  }
}

