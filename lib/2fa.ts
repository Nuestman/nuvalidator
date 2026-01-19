import speakeasy from "speakeasy"
import QRCode from "qrcode"
import { sql } from "./db"

export interface TwoFactorSetup {
  secret: string
  qrCodeUrl: string
  manualEntryKey: string
  backupCodes: string[]
}

/**
 * Generate a new 2FA secret and QR code for a user
 */
export async function generate2FASecret(
  userId: number,
  userEmail: string,
  serviceName: string = "ChurchMGT"
): Promise<TwoFactorSetup> {
  // Generate a secret
  const secret = speakeasy.generateSecret({
    name: `${serviceName} (${userEmail})`,
    issuer: serviceName,
    length: 32,
  })

  // Generate backup codes (10 codes, 8 characters each)
  const backupCodes = Array.from({ length: 10 }, () => {
    return Array.from({ length: 8 }, () => {
      return Math.floor(Math.random() * 10).toString()
    }).join("")
  })

  // Store secret and backup codes in database (not verified yet)
  await sql`
    UPDATE users
    SET two_factor_secret = ${secret.base32},
        two_factor_backup_codes = ${JSON.stringify(backupCodes)},
        two_factor_verified = false
    WHERE id = ${userId}
  `

  // Generate QR code
  const qrCodeUrl = await QRCode.toDataURL(secret.otpauth_url || "")

  return {
    secret: secret.base32 || "",
    qrCodeUrl,
    manualEntryKey: secret.base32 || "",
    backupCodes,
  }
}

/**
 * Verify a TOTP token
 */
export function verify2FAToken(secret: string, token: string): boolean {
  try {
    if (!secret || !token) {
      console.error("[2FA] Missing secret or token for verification")
      return false
    }
    
    // Clean token - remove any whitespace or non-numeric characters
    const cleanToken = token.replace(/\D/g, "")
    if (cleanToken.length !== 6) {
      console.error("[2FA] Invalid token length:", cleanToken.length)
      return false
    }

    const result = speakeasy.totp.verify({
      secret,
      encoding: "base32",
      token: cleanToken,
      window: 2, // Allow 2 time steps (60 seconds) of tolerance
    })
    
    return result === true
  } catch (error) {
    console.error("[2FA] Error in verify2FAToken:", error)
    return false
  }
}

/**
 * Verify a backup code and remove it if valid
 */
export async function verifyBackupCode(
  userId: number,
  code: string
): Promise<boolean> {
  const result = await sql`
    SELECT two_factor_backup_codes
    FROM users
    WHERE id = ${userId}
    LIMIT 1
  ` as Array<{ two_factor_backup_codes: string | null }>

  if (result.length === 0 || !result[0].two_factor_backup_codes) {
    return false
  }

  try {
    const backupCodes = JSON.parse(result[0].two_factor_backup_codes) as string[]
    const codeIndex = backupCodes.indexOf(code)

    if (codeIndex === -1) {
      return false
    }

    // Remove the used backup code
    backupCodes.splice(codeIndex, 1)

    await sql`
      UPDATE users
      SET two_factor_backup_codes = ${JSON.stringify(backupCodes)}
      WHERE id = ${userId}
    `

    return true
  } catch {
    return false
  }
}

/**
 * Enable 2FA for a user (after verification)
 */
export async function enable2FA(userId: number): Promise<void> {
  await sql`
    UPDATE users
    SET two_factor_enabled = true,
        two_factor_verified = true
    WHERE id = ${userId}
  `
}

/**
 * Disable 2FA for a user
 */
export async function disable2FA(userId: number): Promise<void> {
  await sql`
    UPDATE users
    SET two_factor_secret = NULL,
        two_factor_enabled = false,
        two_factor_verified = false,
        two_factor_backup_codes = NULL
    WHERE id = ${userId}
  `
}

/**
 * Check if user has 2FA enabled
 */
export async function is2FAEnabled(userId: number): Promise<boolean> {
  const result = await sql`
    SELECT two_factor_enabled
    FROM users
    WHERE id = ${userId}
    LIMIT 1
  ` as Array<{ two_factor_enabled: boolean | null }>

  return result[0]?.two_factor_enabled === true
}

/**
 * Get user's 2FA secret (for verification during setup)
 */
export async function get2FASecret(userId: number): Promise<string | null> {
  const result = await sql`
    SELECT two_factor_secret
    FROM users
    WHERE id = ${userId}
    LIMIT 1
  ` as Array<{ two_factor_secret: string | null }>

  return result[0]?.two_factor_secret || null
}

/**
 * Check if user is required to have 2FA
 * - 2FA is now optional for all users (including admins)
 * - Regular users: required if tenant.require_2fa is true
 */
export async function is2FARequired(
  userId: number,
  userRole: string,
  tenantId: number | null,
  isSystemSuperUser: boolean
): Promise<boolean> {
  // 2FA is optional for admins - only required if tenant setting is enabled
  // Regular users require 2FA if tenant setting is enabled
  if (tenantId) {
    const result = await sql`
      SELECT require_2fa
      FROM tenants
      WHERE id = ${tenantId}
      LIMIT 1
    ` as Array<{ require_2fa: boolean | null }>

    return result[0]?.require_2fa === true
  }

  return false
}

