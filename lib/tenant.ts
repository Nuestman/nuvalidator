/**
 * Tenant-aware query utilities and helpers
 * 
 * This module provides utilities to ensure all database queries are properly
 * scoped by tenant_id for strict data isolation.
 */

import { sql } from "./db"
import { getCurrentUser, getCurrentTenant, User, Tenant } from "./auth"

/**
 * Get the current tenant ID from the session
 * Throws an error if no tenant is found
 */
export async function requireTenantId(): Promise<number> {
  const tenant = await getCurrentTenant()
  if (!tenant) {
    throw new Error("No active tenant for this user")
  }
  return tenant.id
}

/**
 * Get the current tenant ID from the user
 * Returns null if no tenant is found (doesn't throw)
 */
export async function getTenantId(): Promise<number | null> {
  const user = await getCurrentUser()
  return user?.tenant_id || null
}

/**
 * Verify that a record belongs to the current tenant
 * Throws an error if the record doesn't belong to the tenant
 */
export async function verifyTenantAccess(
  tableName: string,
  recordId: number,
  tenantId?: number
): Promise<void> {
  const currentTenantId = tenantId || (await requireTenantId())

  // Check if record exists and belongs to tenant
  // Note: tableName must be validated/sanitized before calling this function
  // We use a whitelist approach for safety - only allow specific table names
  const allowedTables = [
    'members', 'income_transactions', 'expense_transactions',
    'events', 'announcements', 'prayer_requests', 'ministries'
  ]
  
  if (!allowedTables.includes(tableName)) {
    throw new Error(`Invalid table name: ${tableName}`)
  }
  
  // Use a switch statement to handle each table type safely
  // This ensures type safety and prevents SQL injection
  let result: Array<{ id: number }>
  
  switch (tableName) {
    case 'members':
      result = await sql`SELECT id FROM members WHERE id = ${recordId} AND tenant_id = ${currentTenantId} LIMIT 1` as Array<{ id: number }>
      break
    case 'income_transactions':
      result = await sql`SELECT id FROM income_transactions WHERE id = ${recordId} AND tenant_id = ${currentTenantId} LIMIT 1` as Array<{ id: number }>
      break
    case 'expense_transactions':
      result = await sql`SELECT id FROM expense_transactions WHERE id = ${recordId} AND tenant_id = ${currentTenantId} LIMIT 1` as Array<{ id: number }>
      break
    case 'events':
      result = await sql`SELECT id FROM events WHERE id = ${recordId} AND tenant_id = ${currentTenantId} LIMIT 1` as Array<{ id: number }>
      break
    case 'announcements':
      result = await sql`SELECT id FROM announcements WHERE id = ${recordId} AND tenant_id = ${currentTenantId} LIMIT 1` as Array<{ id: number }>
      break
    case 'prayer_requests':
      result = await sql`SELECT id FROM prayer_requests WHERE id = ${recordId} AND tenant_id = ${currentTenantId} LIMIT 1` as Array<{ id: number }>
      break
    case 'ministries':
      result = await sql`SELECT id FROM ministries WHERE id = ${recordId} AND tenant_id = ${currentTenantId} LIMIT 1` as Array<{ id: number }>
      break
    default:
      throw new Error(`Invalid table name: ${tableName}`)
  }

  if (result.length === 0) {
    throw new Error(`Record not found or access denied`)
  }
}

/**
 * Build a tenant-scoped WHERE clause for SQL queries
 * Use this in raw SQL queries to ensure tenant isolation
 * 
 * Example:
 *   const tenantId = await requireTenantId()
 *   const members = await sql`
 *     SELECT * FROM members
 *     WHERE tenant_id = ${tenantId}
 *     ${tenantWhereClause(tenantId)}
 *   `
 */
export function tenantWhereClause(tenantId: number) {
  return sql`AND tenant_id = ${tenantId}`
}

/**
 * Error class for tenant-related errors
 */
export class TenantError extends Error {
  constructor(
    message: string,
    public code: string = "TENANT_ERROR",
    public statusCode: number = 403
  ) {
    super(message)
    this.name = "TenantError"
  }
}

/**
 * Validate that a user has access to a tenant
 */
export async function validateTenantAccess(userId: number, tenantId: number): Promise<boolean> {
  const result = (await sql`
    SELECT id FROM users
    WHERE id = ${userId} AND tenant_id = ${tenantId} AND is_active = true
    LIMIT 1
  `) as Array<{ id: number }>

  return result.length > 0
}

/**
 * Ensure all tenant-specific data includes tenant_id
 * This is a type-safe way to ensure tenant_id is always included
 */
export interface TenantScopedData {
  tenant_id: number
}

