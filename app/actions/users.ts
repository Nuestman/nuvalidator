"use server"

import { sql } from "@/lib/db"
import { getCurrentUser, hashPassword, hasRole, type UserRole } from "@/lib/auth"
import { requireTenantId } from "@/lib/tenant"
import { revalidatePath } from "next/cache"

export async function createUser(formData: FormData) {
  try {
    const currentUser = await getCurrentUser()
    if (!currentUser || !hasRole(currentUser, ["admin"])) {
      return { error: "Unauthorized. Only admins can create users.", code: "UNAUTHORIZED" }
    }

    if (!currentUser.tenant_id) {
      return { error: "No tenant assigned. Please contact administrator.", code: "NO_TENANT" }
    }

    const tenantId = currentUser.tenant_id
    const email = formData.get("email") as string
    const fullName = formData.get("full_name") as string
    const role = formData.get("role") as UserRole
    const password = formData.get("password") as string

    // Validate inputs
    if (!email || !fullName || !role || !password) {
      return { error: "All required fields must be filled", code: "VALIDATION_ERROR" }
    }

    // Check if email already exists (globally unique)
    const existing = await sql`
      SELECT id FROM users WHERE email = ${email}
    ` as Array<{ id: number }>
    if (existing.length > 0) {
      return { error: "Email already exists", code: "EMAIL_EXISTS" }
    }

    // Hash password
    const passwordHash = await hashPassword(password)

    // Get role_id from roles table
    const roleData = await sql`
      SELECT id FROM roles WHERE name = ${role} LIMIT 1
    ` as Array<{ id: number }>

    if (roleData.length === 0) {
      return { error: "Invalid role", code: "INVALID_ROLE" }
    }

    const roleId = roleData[0].id

    // Generate email verification token
    const { generateTokenWithExpiration } = await import("@/lib/tokens")
    const { token: verificationToken, expiresAt: verificationExpires } = generateTokenWithExpiration()

    // Create user with tenant_id (email not verified, inactive by default until email verified)
    const newUser = await sql`
      INSERT INTO users (email, password_hash, full_name, role, is_active, tenant_id, email_verified, email_verification_token, email_verification_expires)
      VALUES (${email}, ${passwordHash}, ${fullName}, ${role}, false, ${tenantId}, false, ${verificationToken}, ${verificationExpires})
      RETURNING id
    ` as Array<{ id: number }>

    if (newUser.length === 0) {
      return { error: "Failed to create user", code: "CREATE_ERROR" }
    }

    // Add role to user_roles table
    await sql`
      INSERT INTO user_roles (user_id, role_id, tenant_id)
      VALUES (${newUser[0].id}, ${roleId}, ${tenantId})
      ON CONFLICT (user_id, role_id, tenant_id) DO NOTHING
    `

    // Send email verification email
    try {
      const { sendNotification } = await import("@/lib/notifications")
      const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:17011"
      const verificationLink = `${appUrl}/verify-email?token=${verificationToken}`

      await sendNotification({
        notification_type: "email_verification",
        user_id: newUser[0].id,
        tenant_id: tenantId,
        variables: {
          full_name: fullName,
          verification_link: verificationLink,
        },
        channels: ["email"],
        priority: "high",
      })
      console.log(`[ChurchMGT] Verification email sent to ${email}`)
    } catch (error) {
      // Log but don't fail user creation if notification fails
      console.error("[ChurchMGT] Failed to send verification email:", error)
    }

    revalidatePath("/dashboard/users")
    return { success: true }
  } catch (error) {
    console.error("[ChurchMGT] Error creating user:", error)
    return { error: error instanceof Error ? error.message : "Failed to create user", code: "ERROR" }
  }
}

export async function updateUser(userId: number, formData: FormData) {
  try {
    const currentUser = await getCurrentUser()
    if (!currentUser || !hasRole(currentUser, ["admin"])) {
      return { error: "Unauthorized. Only admins can update users.", code: "UNAUTHORIZED" }
    }

    if (!currentUser.tenant_id) {
      return { error: "No tenant assigned. Please contact administrator.", code: "NO_TENANT" }
    }

    const tenantId = currentUser.tenant_id
    const fullName = formData.get("full_name") as string
    const role = formData.get("role") as UserRole
    const isActive = formData.get("is_active") === "true"

    // Verify user belongs to the same tenant
    const targetUser = await sql`
      SELECT id, tenant_id FROM users WHERE id = ${userId}
    ` as Array<{ id: number; tenant_id: number | null }>

    if (targetUser.length === 0) {
      return { error: "User not found", code: "NOT_FOUND" }
    }

    if (targetUser[0].tenant_id !== tenantId) {
      return { error: "Unauthorized. Cannot update users from other tenants.", code: "TENANT_MISMATCH" }
    }

    // Get role_id from roles table
    const roleData = await sql`
      SELECT id FROM roles WHERE name = ${role} LIMIT 1
    ` as Array<{ id: number }>

    if (roleData.length === 0) {
      return { error: "Invalid role", code: "INVALID_ROLE" }
    }

    const roleId = roleData[0].id

    // Update user
    await sql`
      UPDATE users
      SET full_name = ${fullName},
          role = ${role},
          is_active = ${isActive},
          updated_at = NOW()
      WHERE id = ${userId} AND tenant_id = ${tenantId}
    `

    // Update user_roles - remove existing roles and add new one
    await sql`
      DELETE FROM user_roles WHERE user_id = ${userId} AND tenant_id = ${tenantId}
    `

    await sql`
      INSERT INTO user_roles (user_id, role_id, tenant_id)
      VALUES (${userId}, ${roleId}, ${tenantId})
      ON CONFLICT (user_id, role_id, tenant_id) DO NOTHING
    `

    revalidatePath("/dashboard/users")
    return { success: true }
  } catch (error) {
    console.error("[ChurchMGT] Error updating user:", error)
    return { error: error instanceof Error ? error.message : "Failed to update user", code: "ERROR" }
  }
}

export async function deleteUser(userId: number) {
  try {
    const currentUser = await getCurrentUser()
    if (!currentUser || !hasRole(currentUser, ["admin"])) {
      return { error: "Unauthorized. Only admins can delete users.", code: "UNAUTHORIZED" }
    }

    if (!currentUser.tenant_id) {
      return { error: "No tenant assigned. Please contact administrator.", code: "NO_TENANT" }
    }

    const tenantId = currentUser.tenant_id

    // Prevent deleting self
    if (currentUser.id === userId) {
      return { error: "Cannot delete your own account", code: "CANNOT_DELETE_SELF" }
    }

    // Verify user belongs to the same tenant
    const targetUser = await sql`
      SELECT id, tenant_id FROM users WHERE id = ${userId}
    ` as Array<{ id: number; tenant_id: number | null }>

    if (targetUser.length === 0) {
      return { error: "User not found", code: "NOT_FOUND" }
    }

    if (targetUser[0].tenant_id !== tenantId) {
      return { error: "Unauthorized. Cannot delete users from other tenants.", code: "TENANT_MISMATCH" }
    }

    await sql`
      UPDATE users
      SET is_active = false,
          updated_at = NOW()
      WHERE id = ${userId} AND tenant_id = ${tenantId}
    `

    revalidatePath("/dashboard/users")
    return { success: true }
  } catch (error) {
    console.error("[ChurchMGT] Error deleting user:", error)
    return { error: error instanceof Error ? error.message : "Failed to delete user", code: "ERROR" }
  }
}

/**
 * Approve a user (activate their account)
 */
export async function approveUser(userId: number) {
  try {
    const currentUser = await getCurrentUser()
    if (!currentUser || !hasRole(currentUser, ["admin"])) {
      return { error: "Unauthorized. Only admins can approve users.", code: "UNAUTHORIZED" }
    }

    if (!currentUser.tenant_id) {
      return { error: "No tenant assigned. Please contact administrator.", code: "NO_TENANT" }
    }

    const tenantId = currentUser.tenant_id

    // Get target user details including email and full_name
    const targetUser = await sql`
      SELECT id, tenant_id, email_verified, is_active, email, full_name
      FROM users
      WHERE id = ${userId}
    ` as Array<{ id: number; tenant_id: number | null; email_verified: boolean | null; is_active: boolean; email: string; full_name: string }>

    if (targetUser.length === 0) {
      return { error: "User not found", code: "NOT_FOUND" }
    }

    if (targetUser[0].tenant_id !== tenantId) {
      return { error: "Unauthorized. Cannot approve users from other tenants.", code: "TENANT_MISMATCH" }
    }

    if (!targetUser[0].email_verified) {
      return { error: "User must verify their email before they can be approved", code: "EMAIL_NOT_VERIFIED" }
    }

    if (targetUser[0].is_active) {
      return { error: "User is already approved", code: "ALREADY_APPROVED" }
    }

    // Activate the user
    await sql`
      UPDATE users
      SET is_active = true,
          updated_at = NOW()
      WHERE id = ${userId} AND tenant_id = ${tenantId}
    `

    // Send approval notification
    try {
      const { sendNotification } = await import("@/lib/notifications")
      const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:17011"
      const result = await sendNotification({
        notification_type: "user_approved",
        user_id: userId,
        tenant_id: tenantId,
        variables: {
          full_name: targetUser[0].full_name,
          admin_name: currentUser.full_name,
          login_link: `${appUrl}/login`,
        },
        channels: ["email", "in_app"],
        priority: "high",
      })
      if (result.success) {
        console.log(`[ChurchMGT] Approval notification sent successfully to ${targetUser[0].email}`)
      } else {
        console.error(`[ChurchMGT] Approval notification failed:`, result.errors)
      }
    } catch (notifError) {
      console.error("[ChurchMGT] Failed to send approval notification:", notifError)
      // Don't fail approval if notification fails
    }

    revalidatePath("/dashboard/users")
    return { success: true }
  } catch (error) {
    console.error("[ChurchMGT] Error approving user:", error)
    return { error: error instanceof Error ? error.message : "Failed to approve user", code: "ERROR" }
  }
}

/**
 * Deactivate a user (set is_active = false)
 */
export async function deactivateUser(userId: number) {
  try {
    const currentUser = await getCurrentUser()
    if (!currentUser || !hasRole(currentUser, ["admin"])) {
      return { error: "Unauthorized. Only admins can deactivate users.", code: "UNAUTHORIZED" }
    }

    if (!currentUser.tenant_id) {
      return { error: "No tenant assigned. Please contact administrator.", code: "NO_TENANT" }
    }

    const tenantId = currentUser.tenant_id

    // Get target user details
    const targetUser = await sql`
      SELECT id, tenant_id, email, full_name FROM users WHERE id = ${userId}
    ` as Array<{ id: number; tenant_id: number | null; email: string; full_name: string }>

    if (targetUser.length === 0) {
      return { error: "User not found", code: "NOT_FOUND" }
    }

    if (targetUser[0].tenant_id !== tenantId) {
      return { error: "Unauthorized. Cannot deactivate users from other tenants.", code: "TENANT_MISMATCH" }
    }

    // Prevent deactivating yourself
    if (targetUser[0].id === currentUser.id) {
      return { error: "You cannot deactivate your own account", code: "CANNOT_DEACTIVATE_SELF" }
    }

    // Deactivate the user
    await sql`
      UPDATE users
      SET is_active = false,
          updated_at = NOW()
      WHERE id = ${userId} AND tenant_id = ${tenantId}
    `

    // Send deactivation notification
    try {
      const { sendNotification } = await import("@/lib/notifications")
      const result = await sendNotification({
        notification_type: "user_deactivated",
        user_id: userId,
        tenant_id: tenantId,
        variables: {
          full_name: targetUser[0].full_name,
          admin_name: currentUser.full_name,
        },
        channels: ["email", "in_app"],
        priority: "high",
      })
      if (result.success) {
        console.log(`[ChurchMGT] Deactivation notification sent successfully to ${targetUser[0].email}`)
      } else {
        console.error(`[ChurchMGT] Deactivation notification failed:`, result.errors)
      }
    } catch (notifError) {
      console.error("[ChurchMGT] Failed to send deactivation notification:", notifError)
      // Don't fail deactivation if notification fails
    }

    revalidatePath("/dashboard/users")
    return { success: true }
  } catch (error) {
    console.error("[ChurchMGT] Error deactivating user:", error)
    return { error: error instanceof Error ? error.message : "Failed to deactivate user", code: "ERROR" }
  }
}

/**
 * Block a user (set is_active = false, more explicit blocking)
 */
export async function blockUser(userId: number) {
  try {
    const currentUser = await getCurrentUser()
    if (!currentUser || !hasRole(currentUser, ["admin"])) {
      return { error: "Unauthorized. Only admins can block users.", code: "UNAUTHORIZED" }
    }

    if (!currentUser.tenant_id) {
      return { error: "No tenant assigned. Please contact administrator.", code: "NO_TENANT" }
    }

    const tenantId = currentUser.tenant_id

    // Get target user details
    const targetUser = await sql`
      SELECT id, tenant_id, email, full_name FROM users WHERE id = ${userId}
    ` as Array<{ id: number; tenant_id: number | null; email: string; full_name: string }>

    if (targetUser.length === 0) {
      return { error: "User not found", code: "NOT_FOUND" }
    }

    if (targetUser[0].tenant_id !== tenantId) {
      return { error: "Unauthorized. Cannot block users from other tenants.", code: "TENANT_MISMATCH" }
    }

    // Prevent blocking yourself
    if (targetUser[0].id === currentUser.id) {
      return { error: "You cannot block your own account", code: "CANNOT_BLOCK_SELF" }
    }

    // Block the user (same as deactivate, but different notification type)
    await sql`
      UPDATE users
      SET is_active = false,
          updated_at = NOW()
      WHERE id = ${userId} AND tenant_id = ${tenantId}
    `

    // Send block notification
    try {
      const { sendNotification } = await import("@/lib/notifications")
      const result = await sendNotification({
        notification_type: "user_blocked",
        user_id: userId,
        tenant_id: tenantId,
        variables: {
          full_name: targetUser[0].full_name,
          admin_name: currentUser.full_name,
        },
        channels: ["email", "in_app"],
        priority: "high",
      })
      if (result.success) {
        console.log(`[ChurchMGT] Block notification sent successfully to ${targetUser[0].email}`)
      } else {
        console.error(`[ChurchMGT] Block notification failed:`, result.errors)
      }
    } catch (notifError) {
      console.error("[ChurchMGT] Failed to send block notification:", notifError)
      // Don't fail block if notification fails
    }

    revalidatePath("/dashboard/users")
    return { success: true }
  } catch (error) {
    console.error("[ChurchMGT] Error blocking user:", error)
    return { error: error instanceof Error ? error.message : "Failed to block user", code: "ERROR" }
  }
}

export async function resetUserPassword(userId: number, formData: FormData) {
  try {
    const currentUser = await getCurrentUser()
    if (!currentUser || !hasRole(currentUser, ["admin"])) {
      return { error: "Unauthorized. Only admins can reset passwords.", code: "UNAUTHORIZED" }
    }

    if (!currentUser.tenant_id) {
      return { error: "No tenant assigned. Please contact administrator.", code: "NO_TENANT" }
    }

    const tenantId = currentUser.tenant_id
    const newPassword = formData.get("new_password") as string
    if (!newPassword || newPassword.length < 6) {
      return { error: "Password must be at least 6 characters", code: "VALIDATION_ERROR" }
    }

    // Verify user belongs to the same tenant
    const targetUser = await sql`
      SELECT id, tenant_id FROM users WHERE id = ${userId}
    ` as Array<{ id: number; tenant_id: number | null }>

    if (targetUser.length === 0) {
      return { error: "User not found", code: "NOT_FOUND" }
    }

    if (targetUser[0].tenant_id !== tenantId) {
      return { error: "Unauthorized. Cannot reset password for users from other tenants.", code: "TENANT_MISMATCH" }
    }

    const passwordHash = await hashPassword(newPassword)

    await sql`
      UPDATE users
      SET password_hash = ${passwordHash},
          updated_at = NOW()
      WHERE id = ${userId} AND tenant_id = ${tenantId}
    `

    revalidatePath("/dashboard/users")
    return { success: true }
  } catch (error) {
    console.error("[ChurchMGT] Error resetting password:", error)
    return { error: error instanceof Error ? error.message : "Failed to reset password", code: "ERROR" }
  }
}
