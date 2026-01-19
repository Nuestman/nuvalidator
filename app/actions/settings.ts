"use server"

import { sql } from "@/lib/db"
import { getCurrentUser } from "@/lib/auth"
import { revalidatePath } from "next/cache"

export async function getSystemSettings() {
  const user = await getCurrentUser()
  
  if (!user || !user.tenant_id) {
    return { theme: "default", currency: "USD" }
  }

  const settings = await sql`
    SELECT 
      id,
      tenant_id,
      currency,
      settings,
      updated_at
    FROM system_settings 
    WHERE tenant_id = ${user.tenant_id} 
    LIMIT 1
  ` as Array<{ 
    id: number
    tenant_id: number
    currency: string | null
    settings: any
    updated_at?: Date 
  }>

  if (settings.length === 0) {
    return { theme: "default", currency: "USD" }
  }

  const setting = settings[0]
  const settingsJson = setting.settings || {}
  
  return {
    theme: settingsJson.theme || "default",
    currency: setting.currency || "USD",
    church_logo_url: settingsJson.church_logo_url,
  }
}

export async function updateSystemTheme(theme: string) {
  const user = await getCurrentUser()

  if (!user || user.role !== "admin") {
    throw new Error("Unauthorized: Only admins can change system settings")
  }

  if (!user.tenant_id) {
    throw new Error("No tenant assigned")
  }

  // Check if settings exist for this tenant
  const existing = await sql`
    SELECT id, settings FROM system_settings WHERE tenant_id = ${user.tenant_id} LIMIT 1
  ` as Array<{ id: number; settings: any }>

  if (existing.length > 0) {
    // Update existing settings JSONB
    const currentSettings = existing[0].settings || {}
    const updatedSettings = { ...currentSettings, theme }
    await sql`
      UPDATE system_settings 
      SET settings = ${JSON.stringify(updatedSettings)}::jsonb, updated_at = CURRENT_TIMESTAMP
      WHERE tenant_id = ${user.tenant_id}
    `
  } else {
    // Insert new settings with theme in JSONB
    await sql`
      INSERT INTO system_settings (tenant_id, settings) 
      VALUES (${user.tenant_id}, ${JSON.stringify({ theme })}::jsonb)
    `
  }

  revalidatePath("/dashboard/settings")
  return { success: true }
}

export async function updateSystemCurrency(currency: string) {
  const user = await getCurrentUser()

  if (!user || user.role !== "admin") {
    return { error: "Unauthorized: Only admins can change system settings" }
  }

  if (!user.tenant_id) {
    return { error: "No tenant assigned" }
  }

  if (!currency || currency.length > 10) {
    return { error: "Invalid currency code" }
  }

  try {
    // Check if settings exist for this tenant
    const existing = await sql`
      SELECT id FROM system_settings WHERE tenant_id = ${user.tenant_id} LIMIT 1
    ` as Array<{ id: number }>

    if (existing.length > 0) {
      await sql`
        UPDATE system_settings 
        SET currency = ${currency}, updated_at = NOW()
        WHERE tenant_id = ${user.tenant_id}
      `
    } else {
      await sql`
        INSERT INTO system_settings (tenant_id, currency) 
        VALUES (${user.tenant_id}, ${currency})
      `
    }

    revalidatePath("/dashboard/settings")
    return { success: true }
  } catch (error) {
    console.error("[ChurchMGT] Error updating currency:", error)
    return { error: "Failed to update currency" }
  }
}

export async function updateChurchLogo(logoUrl: string) {
  const user = await getCurrentUser()

  if (!user || user.role !== "admin") {
    return { error: "Unauthorized: Only admins can change system settings" }
  }

  if (!user.tenant_id) {
    return { error: "No tenant assigned" }
  }

  try {
    // Check if settings exist for this tenant
    const existing = await sql`
      SELECT id FROM system_settings WHERE tenant_id = ${user.tenant_id} LIMIT 1
    ` as Array<{ id: number }>

    if (existing.length > 0) {
      // Update existing settings JSONB
      const currentSettings = existing[0].settings || {}
      const updatedSettings = { ...currentSettings, church_logo_url: logoUrl || null }
      await sql`
        UPDATE system_settings 
        SET settings = ${JSON.stringify(updatedSettings)}::jsonb, updated_at = CURRENT_TIMESTAMP
        WHERE tenant_id = ${user.tenant_id}
      `
    } else {
      // Insert new settings with logo URL in JSONB
      await sql`
        INSERT INTO system_settings (tenant_id, settings) 
        VALUES (${user.tenant_id}, ${JSON.stringify({ church_logo_url: logoUrl || null })}::jsonb)
      `
    }

    revalidatePath("/dashboard/settings")
    return { success: true }
  } catch (error) {
    console.error("[ChurchMGT] Error updating logo:", error)
    return { error: "Failed to update logo" }
  }
}
