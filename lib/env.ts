/**
 * Environment utilities
 * Provides safe access to environment variables
 */

export function isProduction(): boolean {
  return process.env.NODE_ENV === "production"
}

export function isDevelopment(): boolean {
  return process.env.NODE_ENV === "development"
}

/**
 * Check if 2FA is required in the current environment
 * In production: 2FA is required for admins
 * In development: 2FA is optional
 */
export function is2FARequiredForAdmins(): boolean {
  return isProduction()
}

