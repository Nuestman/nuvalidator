"use server"

import { sql } from "@/lib/db"
import { requireSystemSuperUser } from "@/lib/auth"
import { revalidatePath } from "next/cache"

// Platform-level settings (affects frontend and dashboard defaults)
// Stored with tenant_id = NULL to distinguish from tenant-specific settings

export async function getPlatformSettings() {
  try {
    await requireSystemSuperUser()
  } catch {
    // If not a system super user, return defaults
    return { theme: "default" }
  }

  try {
    const settings = await sql`
      SELECT * FROM system_settings WHERE tenant_id IS NULL LIMIT 1
    ` as Array<{ 
      id: number
      tenant_id: number | null
      theme: string
      church_name?: string
      church_logo_url?: string
      currency?: string
      updated_at?: Date 
    }>

    return settings[0] || { theme: "default", currency: "USD" }
  } catch {
    // If table doesn't exist or error, return defaults
    return { theme: "default" }
  }
}

export async function updatePlatformTheme(theme: string) {
  await requireSystemSuperUser()

  // Check if platform settings exist (tenant_id IS NULL)
  const existing = await sql`
    SELECT id FROM system_settings WHERE tenant_id IS NULL LIMIT 1
  ` as Array<{ id: number }>

  if (existing.length > 0) {
    await sql`
      UPDATE system_settings 
      SET theme = ${theme}, updated_at = NOW()
      WHERE tenant_id IS NULL
    `
  } else {
    await sql`
      INSERT INTO system_settings (tenant_id, theme) 
      VALUES (NULL, ${theme})
    `
  }

  revalidatePath("/platform/settings")
  revalidatePath("/") // Revalidate root layout
  return { success: true } as { success: true } | { error: string }
}

export async function updatePlatformCurrency(currency: string) {
  await requireSystemSuperUser()

  if (!currency || currency.length > 10) {
    return { error: "Invalid currency code" }
  }

  try {
    const existing = await sql`
      SELECT id FROM system_settings WHERE tenant_id IS NULL LIMIT 1
    ` as Array<{ id: number }>

    if (existing.length > 0) {
      await sql`
        UPDATE system_settings 
        SET currency = ${currency}, updated_at = NOW()
        WHERE tenant_id IS NULL
      `
    } else {
      await sql`
        INSERT INTO system_settings (tenant_id, currency) 
        VALUES (NULL, ${currency})
      `
    }

    revalidatePath("/platform/settings")
    return { success: true }
  } catch (error) {
    console.error("[PlatformSettings] Error updating currency:", error)
    return { error: "Failed to update currency" }
  }
}

export async function updatePlatformLogo(logoUrl: string) {
  await requireSystemSuperUser()

  try {
    const existing = await sql`
      SELECT id FROM system_settings WHERE tenant_id IS NULL LIMIT 1
    ` as Array<{ id: number }>

    if (existing.length > 0) {
      await sql`
        UPDATE system_settings 
        SET church_logo_url = ${logoUrl || null}, updated_at = NOW()
        WHERE tenant_id IS NULL
      `
    } else {
      await sql`
        INSERT INTO system_settings (tenant_id, church_logo_url) 
        VALUES (NULL, ${logoUrl || null})
      `
    }

    revalidatePath("/platform/settings")
    return { success: true }
  } catch (error) {
    console.error("[PlatformSettings] Error updating logo:", error)
    return { error: "Failed to update logo" }
  }
}


