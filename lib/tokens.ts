/**
 * Token Generation and Verification Utilities
 * 
 * This module provides utilities for generating and validating
 * time-sensitive tokens for email verification and password reset.
 */

import { sql } from "@/lib/db"
import { randomBytes } from "crypto"

/**
 * Generate a secure random token (32 bytes = 64 hex characters)
 */
export function generateSecureToken(): string {
  return randomBytes(32).toString("hex")
}

/**
 * Generate a token and expiration date (24 hours from now)
 */
export function generateTokenWithExpiration(): { token: string; expiresAt: Date } {
  const token = generateSecureToken()
  const expiresAt = new Date()
  expiresAt.setHours(expiresAt.getHours() + 24) // 24 hours expiration
  
  return { token, expiresAt }
}

/**
 * Verify if a token is valid and not expired
 */
export async function verifyEmailVerificationToken(
  token: string
): Promise<{ valid: boolean; userId?: number; tenantId?: number }> {
  try {
    const result = (await sql`
      SELECT id, tenant_id, email_verification_expires
      FROM users
      WHERE email_verification_token = ${token}
        AND email_verification_expires > NOW()
        AND email_verified = false
      LIMIT 1
    `) as Array<{ id: number; tenant_id: number | null; email_verification_expires: Date }>

    if (result.length === 0) {
      return { valid: false }
    }

    const user = result[0]
    return {
      valid: true,
      userId: user.id,
      tenantId: user.tenant_id || undefined,
    }
  } catch (error) {
    console.error("[Tokens] Error verifying email verification token:", error)
    return { valid: false }
  }
}

/**
 * Verify if a password reset token is valid and not expired
 */
export async function verifyPasswordResetToken(
  token: string
): Promise<{ valid: boolean; userId?: number; tenantId?: number }> {
  try {
    const result = (await sql`
      SELECT id, tenant_id, password_reset_expires
      FROM users
      WHERE password_reset_token = ${token}
        AND password_reset_expires > NOW()
      LIMIT 1
    `) as Array<{ id: number; tenant_id: number | null; password_reset_expires: Date }>

    if (result.length === 0) {
      return { valid: false }
    }

    const user = result[0]
    return {
      valid: true,
      userId: user.id,
      tenantId: user.tenant_id || undefined,
    }
  } catch (error) {
    console.error("[Tokens] Error verifying password reset token:", error)
    return { valid: false }
  }
}

/**
 * Clear email verification token after successful verification
 * Note: This only verifies the email. User must still be approved by admin to be active.
 */
export async function clearEmailVerificationToken(userId: number): Promise<void> {
  await sql`
    UPDATE users
    SET email_verification_token = NULL,
        email_verification_expires = NULL,
        email_verified = true
    WHERE id = ${userId}
  `
}

/**
 * Clear password reset token after successful password reset
 */
export async function clearPasswordResetToken(userId: number): Promise<void> {
  await sql`
    UPDATE users
    SET password_reset_token = NULL,
        password_reset_expires = NULL
    WHERE id = ${userId}
  `
}

