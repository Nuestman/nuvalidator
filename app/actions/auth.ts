"use server"

import { sql } from "@/lib/db"
import { createSession, hashPassword, verifyPassword, logout as logoutUser } from "@/lib/auth"
import { redirect } from "next/navigation"

export async function login(formData: FormData) {
  const email = formData.get("email") as string
  const password = formData.get("password") as string
  const redirectTo = formData.get("redirect") as string | null

  console.log("[ChurchMGT] Login attempt for email:", email)

  if (!email || !password) {
    return { error: "Email and password are required" }
  }

  // Find user with tenant_id and system super user flag
  // Also check if user has admin role via user_roles table
  const result = await sql`
    SELECT 
      u.id, 
      u.email, 
      u.password_hash, 
      u.full_name, 
      u.is_active, 
      u.tenant_id, 
      u.email_verified, 
      u.is_system_super_user, 
      u.two_factor_enabled,
      CASE 
        WHEN EXISTS (
          SELECT 1 FROM user_roles ur
          JOIN roles r ON ur.role_id = r.id
          WHERE ur.user_id = u.id 
          AND r.name = 'admin'
          AND (ur.tenant_id = u.tenant_id OR u.tenant_id IS NULL)
        ) THEN true
        ELSE false
      END as is_admin
    FROM users u
    WHERE u.email = ${email}
    LIMIT 1
  ` as Array<{ id: number; email: string; password_hash: string; full_name: string; is_active: boolean; tenant_id: number | null; email_verified: boolean | null; is_system_super_user: boolean | null; two_factor_enabled: boolean | null; is_admin: boolean }>

  console.log("[ChurchMGT] User found in database:", result.length > 0)

  if (result.length === 0) {
    return { error: "Invalid email or password" }
  }

  const user = result[0]
  const isSystemSuperUser = user.is_system_super_user === true

  // System super users don't require tenant_id, but regular users do
  if (!isSystemSuperUser && !user.tenant_id) {
    return { error: "Account configuration error. Please contact administrator.", code: "NO_TENANT" }
  }

  // For regular users, check if tenant is active and approved
  if (!isSystemSuperUser && user.tenant_id) {
    const tenantCheck = await sql`
      SELECT is_active, approval_status, deleted_at
      FROM tenants
      WHERE id = ${user.tenant_id}
      LIMIT 1
    ` as Array<{ is_active: boolean; approval_status: string | null; deleted_at: Date | null }>

    if (tenantCheck.length > 0) {
      const tenant = tenantCheck[0]
      
      // Check if tenant is soft-deleted
      if (tenant.deleted_at) {
        return { 
          error: "Your organization account has been disabled. Please contact support.", 
          code: "TENANT_DISABLED" 
        }
      }

      // Check if tenant is inactive
      if (!tenant.is_active) {
        return { 
          error: "Your organization account has been disabled. Please contact support.", 
          code: "TENANT_DISABLED" 
        }
      }

      // Check if tenant is approved (only for non-system users)
      if (tenant.approval_status && tenant.approval_status !== 'approved') {
        if (tenant.approval_status === 'pending') {
          return { 
            error: "Your organization registration is pending approval. You will be notified once approved.", 
            code: "TENANT_PENDING_APPROVAL" 
          }
        } else if (tenant.approval_status === 'rejected') {
          return { 
            error: "Your organization registration was rejected. Please contact support for more information.", 
            code: "TENANT_REJECTED" 
          }
        }
      }
    }
  }

  // Verify password
  console.log("[ChurchMGT] Verifying password...")
  const isValid = await verifyPassword(password, user.password_hash)
  console.log("[ChurchMGT] Password valid:", isValid)

  if (!isValid) {
    return { error: "Invalid email or password" }
  }

  // Check if email is verified
  if (!user.email_verified) {
    return { 
      error: "Please verify your email address before logging in. Check your inbox for the verification link.", 
      code: "EMAIL_NOT_VERIFIED",
      needsVerification: true 
    }
  }

  // Check if user is active (approved)
  if (!user.is_active) {
    return { 
      error: "Your account is pending administrator approval. Please wait for an admin to approve your account.", 
      code: "ACCOUNT_PENDING_APPROVAL",
      needsApproval: true 
    }
  }

  // Check if 2FA is enabled - if so, require 2FA verification before creating session
  const twoFactorEnabled = user.two_factor_enabled === true
  console.log("[ChurchMGT] 2FA check - enabled:", twoFactorEnabled, "user id:", user.id)
  
  if (twoFactorEnabled) {
    // Import 2FA verification function
    const { verify2FALogin } = await import("@/app/actions/2fa")
    const twoFactorToken = formData.get("two_factor_token") as string | null
    console.log("[ChurchMGT] 2FA token provided:", !!twoFactorToken, "token length:", twoFactorToken?.length)

    if (!twoFactorToken) {
      // Return that 2FA is required - this will trigger redirect to verify-2fa page
      // Note: This is NOT an error condition - it's a normal part of the 2FA flow
      console.log("[ChurchMGT] 2FA enabled but no token provided - returning 2FA_REQUIRED")
      return {
        code: "2FA_REQUIRED",
        userId: user.id,
        needs2FA: true,
        // Don't include error field - this is not an error
      }
    }

    // Verify 2FA token
    console.log("[ChurchMGT] Verifying 2FA token...")
    const twoFactorResult = await verify2FALogin(user.id, twoFactorToken)
    console.log("[ChurchMGT] 2FA verification result:", twoFactorResult.success, "error:", twoFactorResult.error)
    
    if (!twoFactorResult.success) {
      return {
        error: twoFactorResult.error || "Invalid verification code",
        code: "2FA_INVALID",
        userId: user.id,
        needs2FA: true,
      }
    }
    
    console.log("[ChurchMGT] 2FA verification successful, proceeding with login")
  }

  // 2FA is now optional - no requirement check needed
  // If 2FA is enabled, it will be verified above
  // If 2FA is not enabled, user can proceed normally

  // Create session (this will verify tenant_id and store it in session)
  try {
    const sessionToken = await createSession(user.id)
    console.log(`[ChurchMGT] Session created successfully for user ${user.id}, token: ${sessionToken.substring(0, 8)}...`)
  } catch (error) {
    console.error("[ChurchMGT] Error creating session:", error)
    console.error("[ChurchMGT] Error details:", error instanceof Error ? error.stack : String(error))
    return { error: error instanceof Error ? error.message : "Failed to create session", code: "SESSION_ERROR" }
  }

  // Update last login timestamp
  try {
    await sql`
      UPDATE users
      SET last_login = NOW()
      WHERE id = ${user.id}
    `
  } catch (error) {
    // Ignore if last_login column doesn't exist yet
    console.log("[ChurchMGT] Note: last_login column may not exist. Run migration 014_add_last_login_to_users.sql")
  }

  // Return success with redirect path instead of calling redirect() directly
  // This prevents the NEXT_REDIRECT error from being caught as an unhandled promise rejection
  let redirectPath = redirectTo && redirectTo.startsWith("/") ? redirectTo : "/dashboard"
  
  // System super users should go to platform admin by default
  if (isSystemSuperUser && !redirectTo) {
    redirectPath = "/platform/tenants"
  }
  
  return { success: true, redirect: redirectPath }
}

export async function logout() {
  await logoutUser()
  // Return success instead of redirecting directly to avoid NEXT_REDIRECT error
  // The client will handle the redirect
  return { success: true, redirect: "/login" }
}

// Register normal user (for joining existing organization)
export async function register(formData: FormData) {
  const email = formData.get("email") as string
  const fullName = formData.get("full_name") as string
  const password = formData.get("password") as string

  console.log("[ChurchMGT] Registration attempt for email:", email)

  if (!email || !fullName || !password) {
    return { error: "All fields are required", code: "VALIDATION_ERROR" }
  }

  // Validate email format
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  if (!emailRegex.test(email)) {
    return { error: "Invalid email format", code: "VALIDATION_ERROR" }
  }

  // Validate password length
  if (password.length < 8) {
    return { error: "Password must be at least 8 characters long", code: "VALIDATION_ERROR" }
  }

  try {
    // Check if email already exists
    const existing = await sql`
      SELECT id FROM users WHERE email = ${email} LIMIT 1
    ` as Array<{ id: number }>

    if (existing.length > 0) {
      return { error: "An account with this email already exists", code: "EMAIL_EXISTS" }
    }

    // Hash password
    const passwordHash = await hashPassword(password)

    // For normal user registration, we need tenant context
    // This should come from an invitation link or admin assignment
    // For now, return error asking user to contact admin or use organization registration
    return { 
      error: "Please contact your organization administrator to create an account, or register a new organization instead.", 
      code: "NEEDS_TENANT_CONTEXT" 
    }
  } catch (error) {
    console.error("[ChurchMGT] Registration error:", error)
    return { error: error instanceof Error ? error.message : "Registration failed. Please try again.", code: "ERROR" }
  }
}

// Register organization (tenant) - Step 1: Create tenant
export async function createTenant(formData: FormData) {
  const churchName = formData.get("church_name") as string

  console.log("[ChurchMGT] Tenant creation attempt for:", churchName)

  if (!churchName || churchName.trim().length === 0) {
    return { error: "Church name is required", code: "VALIDATION_ERROR" }
  }

  if (churchName.trim().length < 2) {
    return { error: "Church name must be at least 2 characters", code: "VALIDATION_ERROR" }
  }

  try {
    // Create tenant with approved status and active (no approval required)
    const newTenant = await sql`
      INSERT INTO tenants (name, is_active, approval_status)
      VALUES (${churchName.trim()}, true, 'approved')
      RETURNING id
    ` as Array<{ id: number }>

    if (newTenant.length === 0) {
      return { error: "Failed to create organization", code: "TENANT_CREATE_ERROR" }
    }

    const tenantId = newTenant[0].id

    // Create default system settings for the tenant
    // Check if tenant_id column exists first (in case migration hasn't run)
    try {
      // Try to check if tenant_id column exists
      const columnCheck = await sql`
        SELECT column_name 
        FROM information_schema.columns 
        WHERE table_name = 'system_settings' AND column_name = 'tenant_id'
        LIMIT 1
      ` as Array<{ column_name: string }>

      if (columnCheck.length > 0) {
        // tenant_id column exists, use it
        // First check if settings already exist for this tenant
        const existing = await sql`
          SELECT id FROM system_settings WHERE tenant_id = ${tenantId} LIMIT 1
        ` as Array<{ id: number }>

        if (existing.length > 0) {
        // Update existing
        await sql`
          UPDATE system_settings 
          SET settings = jsonb_set(COALESCE(settings, '{}'::jsonb), '{church_name}', ${JSON.stringify(churchName.trim())}::jsonb),
              updated_at = CURRENT_TIMESTAMP
          WHERE tenant_id = ${tenantId}
        `
        } else {
          // Insert new - check if id is needed (if it's still a primary key)
          const idCheck = await sql`
            SELECT column_name, is_nullable, column_default
            FROM information_schema.columns 
            WHERE table_name = 'system_settings' AND column_name = 'id'
            LIMIT 1
          ` as Array<{ column_name: string; is_nullable: string; column_default: string | null }>

          // Check if id column has a default or sequence
          if (idCheck.length > 0) {
            if (idCheck[0].column_default && idCheck[0].column_default.includes('nextval')) {
              // Has a sequence, let it auto-generate
              await sql`
                INSERT INTO system_settings (tenant_id, settings)
                VALUES (${tenantId}, ${JSON.stringify({ church_name: churchName.trim() })}::jsonb)
              `
            } else if (idCheck[0].is_nullable === 'NO') {
              // id is required but no default, generate it manually
              const maxIdResult = await sql`
                SELECT COALESCE(MAX(id), 0) as max_id FROM system_settings
              ` as Array<{ max_id: number }>
              const nextId = (maxIdResult[0]?.max_id || 0) + 1
              await sql`
                INSERT INTO system_settings (id, tenant_id, settings)
                VALUES (${nextId}, ${tenantId}, ${JSON.stringify({ church_name: churchName.trim() })}::jsonb)
              `
            } else {
              // id is nullable, insert without it
              await sql`
                INSERT INTO system_settings (tenant_id, settings)
                VALUES (${tenantId}, ${JSON.stringify({ church_name: churchName.trim() })}::jsonb)
              `
            }
          } else {
            // No id column, insert without it
            await sql`
              INSERT INTO system_settings (tenant_id, settings)
              VALUES (${tenantId}, ${JSON.stringify({ church_name: churchName.trim() })}::jsonb)
            `
          }
        }
      } else {
        // tenant_id column doesn't exist yet, insert without it (for backward compatibility)
        // This should only happen if migration hasn't been run
        await sql`
          INSERT INTO system_settings (settings)
          VALUES (${JSON.stringify({ church_name: churchName.trim() })}::jsonb)
          ON CONFLICT (id) DO UPDATE SET settings = jsonb_set(COALESCE(settings, '{}'::jsonb), '{church_name}', ${JSON.stringify(churchName.trim())}::jsonb)
        `
      }
    } catch (error) {
      // If there's an error, log it but don't fail the tenant creation
      console.warn("[ChurchMGT] Warning: Could not create system settings:", error)
    }

    console.log("[ChurchMGT] Tenant created successfully:", tenantId)
    return { success: true, tenantId }
  } catch (error) {
    console.error("[ChurchMGT] Tenant creation error:", error)
    return { error: error instanceof Error ? error.message : "Failed to create organization", code: "ERROR" }
  }
}

// Register organization (tenant) - Step 2: Create admin user
export async function registerOrganizationAdmin(formData: FormData) {
  const email = formData.get("email") as string
  const fullName = formData.get("full_name") as string
  const password = formData.get("password") as string
  const tenantIdStr = formData.get("tenant_id") as string

  console.log("[ChurchMGT] Organization admin registration attempt for email:", email)

  if (!email || !fullName || !password) {
    return { error: "All fields are required", code: "VALIDATION_ERROR" }
  }

  if (!tenantIdStr) {
    return { error: "Organization information missing. Please start over.", code: "MISSING_TENANT" }
  }

  const tenantId = Number.parseInt(tenantIdStr)
  if (isNaN(tenantId)) {
    return { error: "Invalid organization information. Please start over.", code: "INVALID_TENANT" }
  }

  // Validate email format
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  if (!emailRegex.test(email)) {
    return { error: "Invalid email format", code: "VALIDATION_ERROR" }
  }

  // Validate password length
  if (password.length < 8) {
    return { error: "Password must be at least 8 characters long", code: "VALIDATION_ERROR" }
  }

  try {
    // Verify tenant exists
    const tenant = await sql`
      SELECT id, is_active, approval_status FROM tenants WHERE id = ${tenantId}
    ` as Array<{ id: number; is_active: boolean; approval_status: string | null }>

    if (tenant.length === 0) {
      return { error: "Organization not found. Please start over.", code: "TENANT_NOT_FOUND" }
    }

    // Allow registration if tenant is approved or if approval_status is null (backward compatibility)
    // Only block if explicitly rejected
    if (tenant[0].approval_status === 'rejected') {
      return { error: "Organization registration was rejected. Please contact support.", code: "TENANT_REJECTED" }
    }

    // Check if email already exists
    const existing = await sql`
      SELECT id FROM users WHERE email = ${email} LIMIT 1
    ` as Array<{ id: number }>

    if (existing.length > 0) {
      return { error: "An account with this email already exists", code: "EMAIL_EXISTS" }
    }

    // Hash password
    const passwordHash = await hashPassword(password)

    // Get admin role_id
    const adminRole = await sql`
      SELECT id FROM roles WHERE name = 'admin' LIMIT 1
    ` as Array<{ id: number }>

    if (adminRole.length === 0) {
      return { error: "System configuration error. Please contact support.", code: "NO_ADMIN_ROLE" }
    }

    // Generate email verification token
    const { generateTokenWithExpiration } = await import("@/lib/tokens")
    const { token: verificationToken, expiresAt: verificationExpires } = generateTokenWithExpiration()

    // Create admin user for the tenant (email not verified, inactive until verified)
    const newUser = await sql`
      INSERT INTO users (email, password_hash, full_name, is_active, tenant_id, email_verified, email_verification_token, email_verification_expires)
      VALUES (${email}, ${passwordHash}, ${fullName}, false, ${tenantId}, false, ${verificationToken}, ${verificationExpires})
      RETURNING id
    ` as Array<{ id: number }>

    if (newUser.length === 0) {
      return { error: "Failed to create user account", code: "USER_CREATE_ERROR" }
    }

    // Add admin role to user_roles table
    // Check if user_roles table exists and has the expected columns
    try {
      const userRolesColumns = await sql`
        SELECT column_name 
        FROM information_schema.columns 
        WHERE table_name = 'user_roles'
        ORDER BY column_name
      ` as Array<{ column_name: string }>

      const columnNames = userRolesColumns.map(c => c.column_name)

      if (columnNames.includes('user_id') && columnNames.includes('role_id') && columnNames.includes('tenant_id')) {
        // New structure with user_id, role_id, tenant_id (from migration 016)
        await sql`
          INSERT INTO user_roles (user_id, role_id, tenant_id)
          VALUES (${newUser[0].id}, ${adminRole[0].id}, ${tenantId})
          ON CONFLICT (user_id, role_id, tenant_id) DO NOTHING
        `
      } else if (columnNames.length > 0) {
        // Table exists but has different structure (old migration 011 structure)
        console.warn("[ChurchMGT] user_roles table exists but has different structure. Skipping role assignment. Please run migration 016.")
      } else {
        // Table doesn't exist yet
        console.warn("[ChurchMGT] user_roles table doesn't exist. Skipping role assignment. Please run migration 016.")
      }
    } catch (error) {
      // Table might not exist, log and continue
      console.warn("[ChurchMGT] Could not assign role to user:", error)
    }

    // Create default income and expense categories for the tenant
    const defaultIncomeCategories = [
      { name: 'Tithes', description: 'Regular tithes from members' },
      { name: 'Offerings', description: 'General offerings and donations' },
      { name: 'Special Offerings', description: 'Special offerings for specific purposes' },
      { name: 'Fundraising', description: 'Income from fundraising events' },
      { name: 'Grants', description: 'Grants and external funding' },
      { name: 'Rental Income', description: 'Income from property rentals' },
      { name: 'Other Income', description: 'Miscellaneous income' },
    ]

    for (const cat of defaultIncomeCategories) {
      try {
        await sql`
          INSERT INTO income_categories (name, description, tenant_id, is_active)
          VALUES (${cat.name}, ${cat.description}, ${tenantId}, true)
        `
      } catch (error) {
        // Ignore unique constraint errors (category already exists for this tenant)
        console.warn(`[ChurchMGT] Could not insert income category ${cat.name}:`, error)
      }
    }

    const defaultExpenseCategories = [
      { name: 'Utilities', description: 'Electricity, water, and other utilities' },
      { name: 'Salaries', description: 'Staff salaries and wages' },
      { name: 'Ministry Programs', description: 'Programs and ministry activities' },
      { name: 'Building Maintenance', description: 'Maintenance and repairs' },
      { name: 'Outreach', description: 'Outreach and evangelism activities' },
      { name: 'Administrative', description: 'Office supplies and administrative costs' },
      { name: 'Benevolence', description: 'Charitable giving and assistance' },
      { name: 'Other Expenses', description: 'Miscellaneous expenses' },
    ]

    for (const cat of defaultExpenseCategories) {
      try {
        await sql`
          INSERT INTO expense_categories (name, description, tenant_id, is_active)
          VALUES (${cat.name}, ${cat.description}, ${tenantId}, true)
        `
      } catch (error) {
        // Ignore unique constraint errors (category already exists for this tenant)
        console.warn(`[ChurchMGT] Could not insert expense category ${cat.name}:`, error)
      }
    }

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
      // Log but don't fail registration if notification fails
      console.error("[ChurchMGT] Failed to send verification email:", error)
    }

    // DO NOT auto-login - user must verify email first
    console.log("[ChurchMGT] Admin user registered successfully. Verification email sent:", email)
    return { 
      success: true, 
      redirect: "/verify-email",
      message: "Registration successful! Please check your email to verify your account before logging in."
    }
  } catch (error) {
    console.error("[ChurchMGT] Registration error:", error)
    return { error: error instanceof Error ? error.message : "Registration failed. Please try again.", code: "ERROR" }
  }
}

export async function forgotPassword(formData: FormData) {
  const email = formData.get("email") as string

  console.log("[ChurchMGT] Password reset request for email:", email)

  if (!email) {
    return { error: "Email is required" }
  }

  // Validate email format
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  if (!emailRegex.test(email)) {
    return { error: "Invalid email format" }
  }

  try {
    // Check if user exists
    const result = await sql`
      SELECT id, email, full_name FROM users WHERE email = ${email} AND email_verified = true LIMIT 1
    ` as Array<{ id: number; email: string; full_name: string }>

    // Always return success to prevent email enumeration
    // Send notification if user exists
    if (result.length > 0) {
      const user = result[0]
      console.log("[ChurchMGT] Password reset requested for existing user:", email)
      
      // Get tenant_id for the user
      const userWithTenant = await sql`
        SELECT tenant_id FROM users WHERE id = ${user.id} LIMIT 1
      ` as Array<{ tenant_id: number | null }>
      
      if (userWithTenant.length > 0 && userWithTenant[0].tenant_id) {
        // Send password reset notification
        try {
          const { sendNotification } = await import("@/lib/notifications")
          const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:17011"
          
      // Generate reset token and store in DB with expiration
      const { generateTokenWithExpiration } = await import("@/lib/tokens")
      const { token: resetToken, expiresAt: resetExpires } = generateTokenWithExpiration()
      
      // Store reset token in database
      await sql`
        UPDATE users
        SET password_reset_token = ${resetToken},
            password_reset_expires = ${resetExpires}
        WHERE id = ${user.id}
      `
      
      const resetLink = `${appUrl}/reset-password?token=${resetToken}&email=${encodeURIComponent(email)}`
      
      await sendNotification({
        notification_type: "password_reset",
        user_id: user.id,
        tenant_id: userWithTenant[0].tenant_id,
        variables: {
          full_name: user.full_name,
          reset_link: resetLink,
          reset_token: resetToken,
        },
        channels: ["email", "in_app"],
        priority: "high",
      })
        } catch (notifError) {
          console.error("[ChurchMGT] Error sending password reset notification:", notifError)
          // Continue - don't fail the request
        }
      }
    } else {
      console.log("[ChurchMGT] Password reset requested for non-existent user:", email)
    }

    // Always return success to prevent email enumeration attacks
    return { success: true }
  } catch (error) {
    console.error("[ChurchMGT] Password reset error:", error)
    // Still return success to prevent information leakage
    return { success: true }
  }
}

export async function changePassword(currentPassword: string, newPassword: string, userId: number) {
  // Get user
  const result = await sql`
    SELECT password_hash FROM users WHERE id = ${userId}
  ` as Array<{ password_hash: string }>

  if (result.length === 0) {
    return { error: "User not found" }
  }

  // Verify current password
  const isValid = await verifyPassword(currentPassword, result[0].password_hash)
  if (!isValid) {
    return { error: "Current password is incorrect" }
  }

  // Hash new password
  const newHash = await hashPassword(newPassword)

  // Update password
  await sql`
    UPDATE users
    SET password_hash = ${newHash}, updated_at = NOW()
    WHERE id = ${userId}
  `

  return { success: true }
}

/**
 * Reset password using reset token
 */
export async function resetPassword(formData: FormData) {
  const token = formData.get("token") as string
  const email = formData.get("email") as string
  const newPassword = formData.get("password") as string

  if (!token || !email || !newPassword) {
    return { error: "Token, email, and password are required", code: "VALIDATION_ERROR" }
  }

  // Validate password length
  if (newPassword.length < 8) {
    return { error: "Password must be at least 8 characters long", code: "VALIDATION_ERROR" }
  }

  try {
    const { verifyPasswordResetToken, clearPasswordResetToken } = await import("@/lib/tokens")
    
    // Verify token
    const verification = await verifyPasswordResetToken(token)
    
    if (!verification.valid || !verification.userId) {
      return { 
        success: false, 
        error: "Invalid or expired reset token", 
        code: "TOKEN_EXPIRED" 
      }
    }

    // Verify email matches
    const userCheck = await sql`
      SELECT id, email FROM users WHERE id = ${verification.userId} AND email = ${email} LIMIT 1
    ` as Array<{ id: number; email: string }>

    if (userCheck.length === 0) {
      return { error: "Invalid token or email", code: "INVALID_CREDENTIALS" }
    }

    // Hash new password
    const passwordHash = await hashPassword(newPassword)

    // Update password and clear reset token
    await sql`
      UPDATE users
      SET password_hash = ${passwordHash},
          updated_at = NOW()
      WHERE id = ${verification.userId}
    `

    await clearPasswordResetToken(verification.userId)

    console.log(`[ChurchMGT] Password reset successful for user ${verification.userId}`)
    return { success: true }
  } catch (error) {
    console.error("[ChurchMGT] Error resetting password:", error)
    return { 
      success: false, 
      error: error instanceof Error ? error.message : "Failed to reset password" 
    }
  }
}

/**
 * Verify email address using verification token
 */
export async function verifyEmail(token: string) {
  try {
    const { verifyEmailVerificationToken, clearEmailVerificationToken } = await import("@/lib/tokens")
    
    const verification = await verifyEmailVerificationToken(token)
    
    if (!verification.valid || !verification.userId) {
      return { 
        success: false, 
        error: "Invalid or expired verification token", 
        code: "TOKEN_EXPIRED" 
      }
    }

    // Clear token and mark email as verified
    await clearEmailVerificationToken(verification.userId)

    console.log(`[ChurchMGT] Email verified for user ${verification.userId}`)
    return { success: true }
  } catch (error) {
    console.error("[ChurchMGT] Error verifying email:", error)
    return { 
      success: false, 
      error: error instanceof Error ? error.message : "Failed to verify email" 
    }
  }
}

/**
 * Resend verification email
 */
export async function resendVerificationEmail() {
  try {
    const { getCurrentUser } = await import("@/lib/auth")
    const user = await getCurrentUser()
    if (!user || !user.tenant_id) {
      return { error: "You must be logged in to resend verification email", code: "UNAUTHORIZED" }
    }

    // Check if already verified
    const userCheck = await sql`
      SELECT email_verified FROM users WHERE id = ${user.id} LIMIT 1
    ` as Array<{ email_verified: boolean | null }>

    if (userCheck[0]?.email_verified) {
      return { error: "Email is already verified", code: "ALREADY_VERIFIED" }
    }

    // Generate new verification token
    const { generateTokenWithExpiration } = await import("@/lib/tokens")
    const { token, expiresAt } = generateTokenWithExpiration()

    // Store token in database
    await sql`
      UPDATE users
      SET email_verification_token = ${token},
          email_verification_expires = ${expiresAt}
      WHERE id = ${user.id}
    `

    // Send verification email
    const { sendNotification } = await import("@/lib/notifications")
    const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:17011"
    const verificationLink = `${appUrl}/verify-email?token=${token}`

    await sendNotification({
      notification_type: "email_verification",
      user_id: user.id,
      tenant_id: user.tenant_id,
      variables: {
        full_name: user.full_name,
        verification_link: verificationLink,
      },
      channels: ["email"],
      priority: "high",
    })

    console.log(`[ChurchMGT] Verification email resent for user ${user.id}`)
    return { success: true }
  } catch (error) {
    console.error("[ChurchMGT] Error resending verification email:", error)
    return { 
      success: false, 
      error: error instanceof Error ? error.message : "Failed to resend verification email" 
    }
  }
}

