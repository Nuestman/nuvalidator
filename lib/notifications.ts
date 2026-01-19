/**
 * Tenant-Aware Notification Service
 * 
 * This service handles all notifications in the system, ensuring they are
 * tenant-scoped and respecting tenant and user notification preferences.
 */

import { sql } from "@/lib/db"
import { getCurrentUser, getTenantForUser } from "@/lib/auth"
import { requireTenantId } from "@/lib/tenant"

export type NotificationChannel = "email" | "push" | "in_app"
export type NotificationStatus = "pending" | "sent" | "delivered" | "failed" | "read"
export type NotificationPriority = "low" | "normal" | "high" | "urgent"

export interface NotificationTemplate {
  id: number
  tenant_id: number
  template_type: string
  notification_channel: NotificationChannel
  subject?: string
  title?: string
  body_template: string
  html_template?: string
  variables: Record<string, string>
  is_active: boolean
}

export interface TenantNotificationSettings {
  id: number
  tenant_id: number
  email_enabled: boolean
  email_from_name?: string
  email_from_address?: string
  email_reply_to?: string
  push_enabled: boolean
  push_api_key?: string
  push_api_secret?: string
  push_project_id?: string
  notification_preferences: Record<string, Record<NotificationChannel, boolean>>
  notification_frequency: Record<string, string>
}

export interface UserNotificationPreferences {
  id: number
  user_id: number
  tenant_id: number
  email_enabled: boolean
  push_enabled: boolean
  in_app_enabled: boolean
  type_preferences: Record<string, Record<NotificationChannel, boolean>>
  frequency_preferences: Record<string, string>
}

export interface NotificationData {
  notification_type: string
  user_id: number
  tenant_id: number
  variables: Record<string, any>
  channels?: NotificationChannel[]
  priority?: NotificationPriority
  metadata?: Record<string, any>
}

/**
 * Replace template variables with actual values
 */
function replaceTemplateVariables(template: string, variables: Record<string, any>): string {
  let result = template
  for (const [key, value] of Object.entries(variables)) {
    // Handle null/undefined values
    const replacementValue = value != null ? String(value) : ""
    const regex = new RegExp(`\\{\\{${key}\\}\\}`, "g")
    result = result.replace(regex, replacementValue)
  }
  return result
}

/**
 * Get tenant notification settings
 */
export async function getTenantNotificationSettings(
  tenantId: number
): Promise<TenantNotificationSettings | null> {
  const result = (await sql`
    SELECT * FROM tenant_notification_settings
    WHERE tenant_id = ${tenantId}
    LIMIT 1
  `) as Array<TenantNotificationSettings>

  return result[0] || null
}

/**
 * Get user notification preferences
 */
export async function getUserNotificationPreferences(
  userId: number,
  tenantId: number
): Promise<UserNotificationPreferences | null> {
  const result = (await sql`
    SELECT * FROM user_notification_preferences
    WHERE user_id = ${userId} AND tenant_id = ${tenantId}
    LIMIT 1
  `) as Array<UserNotificationPreferences>

  return result[0] || null
}

/**
 * Get notification template for a tenant
 */
export async function getNotificationTemplate(
  tenantId: number,
  templateType: string,
  channel: NotificationChannel
): Promise<NotificationTemplate | null> {
  const result = (await sql`
    SELECT * FROM notification_templates
    WHERE tenant_id = ${tenantId}
      AND template_type = ${templateType}
      AND notification_channel = ${channel}
      AND is_active = true
    LIMIT 1
  `) as Array<NotificationTemplate>

  return result[0] || null
}

/**
 * Check if a notification should be sent via a specific channel
 */
async function shouldSendNotification(
  tenantId: number,
  userId: number,
  notificationType: string,
  channel: NotificationChannel
): Promise<boolean> {
  // Get tenant settings
  const tenantSettings = await getTenantNotificationSettings(tenantId)
  if (!tenantSettings) {
    return false // No settings, don't send
  }

  // Check if channel is enabled at tenant level
  if (channel === "email" && !tenantSettings.email_enabled) {
    return false
  }
  if (channel === "push" && !tenantSettings.push_enabled) {
    return false
  }

  // Check tenant-level preferences for this notification type
  const tenantPrefs = tenantSettings.notification_preferences[notificationType]
  if (tenantPrefs && tenantPrefs[channel] === false) {
    return false
  }

  // Get user preferences
  const userPrefs = await getUserNotificationPreferences(userId, tenantId)
  
  // Check user-level channel preferences
  if (userPrefs) {
    if (channel === "email" && userPrefs.email_enabled === false) {
      return false
    }
    if (channel === "push" && userPrefs.push_enabled === false) {
      return false
    }
    if (channel === "in_app" && userPrefs.in_app_enabled === false) {
      return false
    }

    // Check user-level type preferences
    if (userPrefs.type_preferences && userPrefs.type_preferences[notificationType]) {
      const userTypePrefs = userPrefs.type_preferences[notificationType]
      if (userTypePrefs && typeof userTypePrefs === 'object' && userTypePrefs[channel] === false) {
        return false
      }
    }
  }

  return true
}

/**
 * Get tenant branding information for templates
 */
async function getTenantBranding(tenantId: number): Promise<Record<string, string>> {
  const result = (await sql`
    SELECT 
      t.name as church_name, 
      COALESCE(s.settings->>'church_logo_url', NULL) as church_logo_url,
      COALESCE(s.settings->>'theme', 'default') as theme
    FROM tenants t
    LEFT JOIN system_settings s ON s.tenant_id = t.id
    WHERE t.id = ${tenantId}
    LIMIT 1
  `) as Array<{
    church_name: string
    church_logo_url: string | null
    theme: string | null
  }>

  if (result.length === 0) {
    return { church_name: "Church" }
  }

  const data = result[0]
  return {
    church_name: data.church_name || "Church",
    church_logo_url: data.church_logo_url || "",
    theme: data.theme || "default",
  }
}

/**
 * Wrap email template with header and footer
 */
function wrapEmailTemplate(
  htmlBody: string,
  tenantName: string,
  logoUrl: string | null
): string {
  // Ensure logo URL is absolute (required for email clients)
  let absoluteLogoUrl = logoUrl
  if (logoUrl && !logoUrl.startsWith("http://") && !logoUrl.startsWith("https://")) {
    // If relative URL, try to make it absolute (this is a fallback)
    // In production, logos should always be absolute URLs (e.g., from blob storage CDN)
    absoluteLogoUrl = null
  }
  
  const logoHtml = absoluteLogoUrl
    ? `<img src="${absoluteLogoUrl}" alt="${tenantName}" width="200" height="auto" style="max-width: 200px; height: auto; margin: 0 auto; display: block; border: 0;" />`
    : `<h1 style="text-align: center; color: #2563eb; margin: 0; font-size: 24px;">${tenantName}</h1>`

  const header = `
    <div style="background-color: #f8fafc; padding: 20px; text-align: center; border-bottom: 2px solid #e2e8f0;">
      ${logoHtml}
    </div>
  `

  const footer = `
    <div style="background-color: #f8fafc; padding: 20px; margin-top: 30px; border-top: 2px solid #e2e8f0; text-align: center; color: #64748b; font-size: 12px;">
      <p style="margin: 0;">This email was sent by ${tenantName}</p>
      <p style="margin: 5px 0 0 0;">© ${new Date().getFullYear()} ${tenantName}. All rights reserved.</p>
    </div>
  `

  // Extract body content (remove existing html/body tags if present)
  let bodyContent = htmlBody
  bodyContent = bodyContent.replace(/<html[^>]*>/gi, "").replace(/<\/html>/gi, "")
  bodyContent = bodyContent.replace(/<body[^>]*>/gi, "").replace(/<\/body>/gi, "")

  return `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
      </head>
      <body style="margin: 0; padding: 0; font-family: Arial, sans-serif; background-color: #ffffff;">
        ${header}
        <div style="max-width: 600px; margin: 0 auto; padding: 20px;">
          ${bodyContent}
        </div>
        ${footer}
      </body>
    </html>
  `
}

/**
 * Send email notification
 */
async function sendEmailNotification(
  tenantId: number,
  userId: number,
  template: NotificationTemplate,
  variables: Record<string, any>,
  priority: NotificationPriority = "normal"
): Promise<{ success: boolean; error?: string }> {
  try {
    console.log(`[Notifications] Preparing email notification for user ${userId}, tenant ${tenantId}, type: ${template.template_type}`)
    
    const tenantSettings = await getTenantNotificationSettings(tenantId)
    if (!tenantSettings || !tenantSettings.email_enabled) {
      console.log(`[Notifications] Email notifications disabled for tenant ${tenantId}`)
      return { success: false, error: "Email notifications disabled for tenant" }
    }

    // Get user email and full_name
    const userResult = (await sql`
      SELECT email, full_name FROM users WHERE id = ${userId} LIMIT 1
    `) as Array<{ email: string; full_name: string }>

    if (userResult.length === 0) {
      console.error(`[Notifications] User ${userId} not found`)
      return { success: false, error: "User not found" }
    }

    const user = userResult[0]
    
    // Get tenant branding for logo
    const branding = await getTenantBranding(tenantId)
    
    // Add full_name and user email to variables (ensure these are always available)
    const allVariables = {
      ...variables,
      full_name: user.full_name || variables.user_name || "User",
      user_name: user.full_name || variables.user_name || "User", // Support both for backward compatibility
      user_email: user.email,
      ...branding,
    }
    
    console.log(`[Notifications] Sending email to ${user.email} with variables:`, Object.keys(allVariables))

    const subject = template.subject ? replaceTemplateVariables(template.subject, allVariables) : ""
    const body = replaceTemplateVariables(template.body_template, allVariables)
    
    // Wrap HTML template with header/footer if it exists
    let htmlBody = template.html_template
      ? replaceTemplateVariables(template.html_template, allVariables)
      : null
    
    if (htmlBody) {
      htmlBody = wrapEmailTemplate(htmlBody, branding.church_name, branding.church_logo_url || null)
    }

    // Create notification record first (pending status)
    const notificationResult = (await sql`
      INSERT INTO notifications (
        tenant_id, user_id, notification_type, notification_channel,
        subject, body, html_body, status, priority, metadata
      )
      VALUES (
        ${tenantId}, ${userId}, ${template.template_type}, 'email',
        ${subject}, ${body}, ${htmlBody || null}, 'pending', ${priority},
        '{}'::jsonb
      )
      RETURNING id
    `) as Array<{ id: number }>

    const notificationId = notificationResult[0].id

    // Send email using email service
    try {
      const { sendEmail } = await import("@/lib/email")
      console.log(`[Notifications] Attempting to send email to ${user.email}...`)
      
      const emailResult = await sendEmail({
        to: user.email,
        subject,
        text: body,
        html: htmlBody || undefined,
      })

      if (emailResult.success) {
        console.log(`[Notifications] ✅ Email sent successfully to ${user.email} (notification ID: ${notificationId})`)
        // Update to sent status
        await sql`
          UPDATE notifications
          SET status = 'sent', sent_at = NOW()
          WHERE id = ${notificationId}
        `
        return { success: true }
      } else {
        const errorMsg = emailResult.error || "Failed to send email"
        console.error(`[Notifications] ❌ Email send failed to ${user.email}: ${errorMsg} (notification ID: ${notificationId})`)
        // Update to failed status
        await sql`
          UPDATE notifications
          SET status = 'failed', metadata = ${JSON.stringify({ error: errorMsg })}::jsonb
          WHERE id = ${notificationId}
        `
        return { success: false, error: errorMsg }
      }
    } catch (emailError) {
      const errorMsg = emailError instanceof Error ? emailError.message : "Unknown error"
      console.error(`[Notifications] ❌ Exception while sending email to ${user.email}: ${errorMsg}`, emailError)
      // Update to failed status
      await sql`
        UPDATE notifications
        SET status = 'failed', metadata = ${JSON.stringify({ error: errorMsg })}::jsonb
        WHERE id = ${notificationId}
      `
      return {
        success: false,
        error: errorMsg,
      }
    }

  } catch (error) {
    const errorMsg = error instanceof Error ? error.message : "Unknown error"
    console.error(`[Notifications] ❌ Unexpected error in sendEmailNotification: ${errorMsg}`, error)
    return { success: false, error: errorMsg }
  }
}

/**
 * Send push notification
 */
async function sendPushNotification(
  tenantId: number,
  userId: number,
  template: NotificationTemplate,
  variables: Record<string, any>,
  priority: NotificationPriority = "normal"
): Promise<{ success: boolean; error?: string }> {
  try {
    const tenantSettings = await getTenantNotificationSettings(tenantId)
    if (!tenantSettings || !tenantSettings.push_enabled) {
      return { success: false, error: "Push notifications disabled for tenant" }
    }

    const title = template.title ? replaceTemplateVariables(template.title, variables) : ""
    const body = replaceTemplateVariables(template.body_template, variables)

    // TODO: Integrate with actual push notification service (e.g., Firebase Cloud Messaging)
    console.log(`[Notifications] Would send push notification to user ${userId}: ${title}`)

    // Create notification record
    const notificationResult = (await sql`
      INSERT INTO notifications (
        tenant_id, user_id, notification_type, notification_channel,
        title, body, status, priority, metadata
      )
      VALUES (
        ${tenantId}, ${userId}, ${template.template_type}, 'push',
        ${title}, ${body}, 'pending', ${priority}, '{}'::jsonb
      )
      RETURNING id
    `) as Array<{ id: number }>

    // Update to sent status
    await sql`
      UPDATE notifications
      SET status = 'sent', sent_at = NOW()
      WHERE id = ${notificationResult[0].id}
    `

    return { success: true }
  } catch (error) {
    console.error("[Notifications] Push send error:", error)
    return { success: false, error: error instanceof Error ? error.message : "Unknown error" }
  }
}

/**
 * Send in-app notification
 */
async function sendInAppNotification(
  tenantId: number,
  userId: number,
  template: NotificationTemplate,
  variables: Record<string, any>,
  priority: NotificationPriority = "normal",
  metadata?: Record<string, any>
): Promise<{ success: boolean; error?: string }> {
  try {
    const title = template.title ? replaceTemplateVariables(template.title, variables) : ""
    const body = replaceTemplateVariables(template.body_template, variables)

    // Create notification record (in-app notifications are always created)
    await sql`
      INSERT INTO notifications (
        tenant_id, user_id, notification_type, notification_channel,
        title, body, status, priority, metadata
      )
      VALUES (
        ${tenantId}, ${userId}, ${template.template_type}, 'in_app',
        ${title}, ${body}, 'pending', ${priority}, ${metadata ? JSON.stringify(metadata) : '{}'}::jsonb
      )
    `

    return { success: true }
  } catch (error) {
    console.error("[Notifications] In-app notification error:", error)
    return { success: false, error: error instanceof Error ? error.message : "Unknown error" }
  }
}

/**
 * Main function to send a notification
 */
export async function sendNotification(data: NotificationData): Promise<{
  success: boolean
  errors?: Record<string, string>
  notificationIds?: number[]
}> {
  const { notification_type, user_id, tenant_id, variables, channels, priority = "normal", metadata } = data

  // Get tenant branding and user info to add to variables
  const branding = await getTenantBranding(tenant_id)
  
  // Get user full_name if not already in variables
  let userFullName = variables.full_name || variables.user_name
  if (!userFullName) {
    const userResult = (await sql`
      SELECT full_name FROM users WHERE id = ${user_id} LIMIT 1
    `) as Array<{ full_name: string }>
    if (userResult.length > 0) {
      userFullName = userResult[0].full_name
    }
  }
  
  const allVariables = {
    ...variables,
    full_name: userFullName || "User",
    user_name: userFullName || variables.user_name || "User", // Support both
    ...branding,
  }

  // Determine which channels to use
  const channelsToUse = channels || ["email", "in_app"]

  const errors: Record<string, string> = {}
  const notificationIds: number[] = []

  for (const channel of channelsToUse) {
    // Check if notification should be sent via this channel
    const shouldSend = await shouldSendNotification(tenant_id, user_id, notification_type, channel)
    if (!shouldSend) {
      console.log(`[Notifications] Skipping ${channel} channel for ${notification_type} - not enabled or preferences disabled`)
      continue
    }

    // Get template for this channel
    const template = await getNotificationTemplate(tenant_id, notification_type, channel)
    if (!template) {
      const errorMsg = `No template found for ${notification_type} on ${channel}`
      console.error(`[Notifications] ${errorMsg} (tenant_id: ${tenant_id})`)
      errors[channel] = errorMsg
      continue
    }
    
    console.log(`[Notifications] Template found for ${notification_type} on ${channel} (template_id: ${template.id})`)

    // Send notification based on channel
    let result: { success: boolean; error?: string }

    switch (channel) {
      case "email":
        result = await sendEmailNotification(tenant_id, user_id, template, allVariables, priority)
        break
      case "push":
        result = await sendPushNotification(tenant_id, user_id, template, allVariables, priority)
        break
      case "in_app":
        result = await sendInAppNotification(tenant_id, user_id, template, allVariables, priority, metadata)
        break
      default:
        result = { success: false, error: `Unknown channel: ${channel}` }
    }

    if (!result.success) {
      errors[channel] = result.error || "Unknown error"
    } else {
      // Get the notification ID (for email and push, it was created in the send function)
      if (channel === "in_app") {
        const notificationResult = (await sql`
          SELECT id FROM notifications
          WHERE tenant_id = ${tenant_id}
            AND user_id = ${user_id}
            AND notification_type = ${notification_type}
            AND notification_channel = 'in_app'
          ORDER BY created_at DESC
          LIMIT 1
        `) as Array<{ id: number }>

        if (notificationResult.length > 0) {
          notificationIds.push(notificationResult[0].id)
        }
      }
    }
  }

  return {
    success: Object.keys(errors).length === 0,
    errors: Object.keys(errors).length > 0 ? errors : undefined,
    notificationIds: notificationIds.length > 0 ? notificationIds : undefined,
  }
}

/**
 * Get user's unread notifications
 */
export async function getUserNotifications(
  userId: number,
  tenantId: number,
  limit: number = 50
): Promise<Array<{
  id: number
  notification_type: string
  title: string | null
  body: string
  status: string
  priority: string
  created_at: Date | string
  metadata: Record<string, any>
}>> {
  const result = (await sql`
    SELECT id, notification_type, title, body, status, priority, created_at, metadata
    FROM notifications
    WHERE user_id = ${userId} AND tenant_id = ${tenantId}
    ORDER BY created_at DESC
    LIMIT ${limit}
  `) as Array<{
    id: number
    notification_type: string
    title: string | null
    body: string
    status: string
    priority: string
    created_at: Date | string
    metadata: Record<string, any>
  }>

  return result
}

/**
 * Mark notification as read
 */
export async function markNotificationAsRead(notificationId: number, userId: number): Promise<boolean> {
  try {
    await sql`
      UPDATE notifications
      SET status = 'read', read_at = NOW()
      WHERE id = ${notificationId} AND user_id = ${userId}
    `
    return true
  } catch (error) {
    console.error("[Notifications] Error marking notification as read:", error)
    return false
  }
}

/**
 * Mark all notifications as read for a user
 */
export async function markAllNotificationsAsRead(userId: number, tenantId: number): Promise<boolean> {
  try {
    await sql`
      UPDATE notifications
      SET status = 'read', read_at = NOW()
      WHERE user_id = ${userId} AND tenant_id = ${tenantId} AND status != 'read'
    `
    return true
  } catch (error) {
    console.error("[Notifications] Error marking all notifications as read:", error)
    return false
  }
}

/**
 * Get unread notification count for a user
 */
export async function getUnreadNotificationCount(userId: number, tenantId: number): Promise<number> {
  try {
    // Check if notifications table exists
    const tableExists = await sql`
      SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_name = 'notifications'
      )
    ` as Array<{ exists: boolean }>

    if (!tableExists[0]?.exists) {
      // Table doesn't exist, return 0
      return 0
    }

    const result = (await sql`
      SELECT COUNT(*) as count
      FROM notifications
      WHERE user_id = ${userId}
        AND tenant_id = ${tenantId}
        AND status != 'read'
        AND notification_channel = 'in_app'
    `) as Array<{ count: bigint }>

    return Number(result[0]?.count || 0)
  } catch (error) {
    // If table doesn't exist or any other error, return 0
    // This allows the app to work without notifications table
    console.error("[Notifications] Error getting unread count:", error)
    return 0
  }
}

