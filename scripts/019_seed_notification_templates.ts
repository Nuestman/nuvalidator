/**
 * Seed Default Notification Templates
 * 
 * This script creates default notification templates for all tenants.
 * Run this after creating tenants to set up default templates.
 */

// Load environment variables from .env.local
import dotenv from "dotenv"
import { join } from "path"

// Load .env.local file (Next.js uses .env.local by default)
dotenv.config({ path: join(process.cwd(), ".env.local") })
// Fallback to .env if .env.local doesn't exist
dotenv.config({ path: join(process.cwd(), ".env") })

import { sql } from "../lib/db"

async function seedNotificationTemplates() {
  try {
    console.log("[Seed] Starting notification template seeding...")

    // Get all tenants
    const tenants = (await sql`
      SELECT id, name FROM tenants WHERE is_active = true
    `) as Array<{ id: number; name: string }>

    if (tenants.length === 0) {
      console.log("[Seed] No active tenants found. Skipping template seeding.")
      return
    }

    console.log(`[Seed] Found ${tenants.length} tenant(s). Creating templates...`)

    // Default templates to create
    const templates = [
      // Email Verification
      {
        template_type: "email_verification",
        notification_channel: "email" as const,
        subject: "Verify Your Email Address - {{church_name}}",
        title: null,
        body_template: "Hello {{full_name}},\n\nThank you for registering with {{church_name}}! Please verify your email address by clicking the link below:\n\n{{verification_link}}\n\nThis link will expire in 24 hours.\n\nIf you didn't create an account, please ignore this email.\n\nBlessings,\n{{church_name}} Team",
        html_template: `
          <html>
            <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
              <div style="max-width: 600px; margin: 0 auto; padding: 20px;">
                <h2 style="color: #2563eb;">Verify Your Email Address</h2>
                <p>Hello {{full_name}},</p>
                <p>Thank you for registering with {{church_name}}! Please verify your email address to complete your registration.</p>
                <p style="margin: 30px 0;">
                  <a href="{{verification_link}}" style="background-color: #2563eb; color: white; padding: 12px 24px; text-decoration: none; border-radius: 5px; display: inline-block;">Verify Email Address</a>
                </p>
                <p style="font-size: 14px; color: #666;">Or copy and paste this link into your browser:</p>
                <p style="font-size: 12px; color: #999; word-break: break-all;">{{verification_link}}</p>
                <p style="font-size: 14px; color: #666;">This link will expire in 24 hours.</p>
                <p style="font-size: 14px; color: #666;">If you didn't create an account, please ignore this email.</p>
                <p>Blessings,<br>{{church_name}} Team</p>
              </div>
            </body>
          </html>
        `,
        variables: {},
        is_active: true,
      },
      // Welcome Email
      {
        template_type: "welcome_email",
        notification_channel: "email" as const,
        subject: "Welcome to {{church_name}}",
        title: null,
        body_template: "Hello {{full_name}},\n\nWelcome to {{church_name}}! We're excited to have you join our community.\n\nYour account has been created successfully. You can now access the church management system.\n\nIf you have any questions, please don't hesitate to reach out.\n\nBlessings,\n{{church_name}} Team",
        html_template: `
          <html>
            <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
              <div style="max-width: 600px; margin: 0 auto; padding: 20px;">
                <h2 style="color: #2563eb;">Welcome to {{church_name}}!</h2>
                <p>Hello {{full_name}},</p>
                <p>Welcome to {{church_name}}! We're excited to have you join our community.</p>
                <p>Your account has been created successfully. You can now access the church management system.</p>
                <p>If you have any questions, please don't hesitate to reach out.</p>
                <p>Blessings,<br>{{church_name}} Team</p>
              </div>
            </body>
          </html>
        `,
        variables: {},
        is_active: true,
      },
      {
        template_type: "welcome_email",
        notification_channel: "in_app" as const,
        subject: null,
        title: "Welcome to {{church_name}}!",
        body_template: "Hello {{full_name}}, welcome to {{church_name}}! Your account has been created successfully.",
        html_template: null,
        variables: {},
        is_active: true,
      },
      // Password Reset
      {
        template_type: "password_reset",
        notification_channel: "email" as const,
        subject: "Reset Your Password - {{church_name}}",
        title: null,
        body_template: "Hello {{full_name}},\n\nYou requested to reset your password for your {{church_name}} account.\n\nClick the link below to reset your password:\n{{reset_link}}\n\nThis link will expire in 24 hours.\n\nIf you didn't request this, please ignore this email.\n\nBlessings,\n{{church_name}} Team",
        html_template: `
          <html>
            <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
              <div style="max-width: 600px; margin: 0 auto; padding: 20px;">
                <h2 style="color: #2563eb;">Reset Your Password</h2>
                <p>Hello {{full_name}},</p>
                <p>You requested to reset your password for your {{church_name}} account.</p>
                <p style="margin: 30px 0;">
                  <a href="{{reset_link}}" style="background-color: #2563eb; color: white; padding: 12px 24px; text-decoration: none; border-radius: 5px; display: inline-block;">Reset Password</a>
                </p>
                <p style="font-size: 14px; color: #666;">This link will expire in 24 hours.</p>
                <p style="font-size: 14px; color: #666;">If you didn't request this, please ignore this email.</p>
                <p>Blessings,<br>{{church_name}} Team</p>
              </div>
            </body>
          </html>
        `,
        variables: {},
        is_active: true,
      },
      {
        template_type: "password_reset",
        notification_channel: "in_app" as const,
        subject: null,
        title: "Password Reset Requested",
        body_template: "A password reset link has been sent to your email.",
        html_template: null,
        variables: {},
        is_active: true,
      },
      // Event Created
      {
        template_type: "event_created",
        notification_channel: "in_app" as const,
        subject: null,
        title: "Event Created: {{event_title}}",
        body_template: "Your event '{{event_title}}' has been created and scheduled for {{event_date}} at {{event_time}}. Location: {{event_location}}",
        html_template: null,
        variables: {},
        is_active: true,
      },
      // Prayer Request - Email
      {
        template_type: "prayer_request",
        notification_channel: "email" as const,
        subject: "{{request_priority}} Priority Prayer Request from {{requester_name}} - {{church_name}}",
        title: null,
        body_template: "Hello {{full_name}},\n\n{{requester_name}} has submitted a {{request_priority}} priority prayer request.\n\nRequest: {{request_title}}\n\nPlease keep this in your prayers.\n\nBlessings,\n{{church_name}} Team",
        html_template: `
          <html>
            <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
              <div style="max-width: 600px; margin: 0 auto; padding: 20px;">
                <h2 style="color: #2563eb;">Prayer Request - {{request_priority}} Priority</h2>
                <p>Hello {{full_name}},</p>
                <p><strong>{{requester_name}}</strong> has submitted a <strong>{{request_priority}}</strong> priority prayer request.</p>
                <div style="background-color: #f8fafc; padding: 15px; border-radius: 5px; margin: 20px 0;">
                  <p style="margin: 0; font-weight: bold;">{{request_title}}</p>
                </div>
                <p>Please keep this in your prayers.</p>
                <p>Blessings,<br>{{church_name}} Team</p>
              </div>
            </body>
          </html>
        `,
        variables: {},
        is_active: true,
      },
      // Prayer Request - In App
      {
        template_type: "prayer_request",
        notification_channel: "in_app" as const,
        subject: null,
        title: "New Prayer Request from {{requester_name}}",
        body_template: "{{requester_name}} has submitted a {{request_priority}} priority prayer request: {{request_title}}",
        html_template: null,
        variables: {},
        is_active: true,
      },
      // Announcement - Email
      {
        template_type: "announcement",
        notification_channel: "email" as const,
        subject: "New Announcement: {{announcement_title}} - {{church_name}}",
        title: null,
        body_template: "Hello {{full_name}},\n\n{{author_name}} has published a new announcement:\n\n{{announcement_content}}\n\nThank you,\n{{church_name}} Team",
        html_template: `
          <html>
            <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
              <div style="max-width: 600px; margin: 0 auto; padding: 20px;">
                <h2 style="color: #2563eb;">New Announcement</h2>
                <p>Hello {{full_name}},</p>
                <p><strong>{{author_name}}</strong> has published a new announcement:</p>
                <div style="background-color: #f8fafc; padding: 15px; border-radius: 5px; margin: 20px 0; border-left: 4px solid #2563eb;">
                  <h3 style="margin-top: 0; color: #1e40af;">{{announcement_title}}</h3>
                  <p style="margin-bottom: 0; white-space: pre-wrap;">{{announcement_content}}</p>
                </div>
                <p>Thank you,<br>{{church_name}} Team</p>
              </div>
            </body>
          </html>
        `,
        variables: {},
        is_active: true,
      },
      // Announcement - In App
      {
        template_type: "announcement",
        notification_channel: "in_app" as const,
        subject: null,
        title: "New Announcement: {{announcement_title}}",
        body_template: "{{author_name}} has published a new announcement: {{announcement_content}}",
        html_template: null,
        variables: {},
        is_active: true,
      },
      // User Approved
      {
        template_type: "user_approved",
        notification_channel: "email" as const,
        subject: "Account Approved - {{church_name}}",
        title: null,
        body_template: "Hello {{full_name}},\n\nGreat news! Your account has been approved by {{admin_name}}.\n\nYou can now log in and access the {{church_name}} management system.\n\nWelcome aboard!\n\nBlessings,\n{{church_name}} Team",
        html_template: `
          <html>
            <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
              <div style="max-width: 600px; margin: 0 auto; padding: 20px;">
                <h2 style="color: #2563eb;">Account Approved!</h2>
                <p>Hello {{full_name}},</p>
                <p>Great news! Your account has been approved by <strong>{{admin_name}}</strong>.</p>
                <p>You can now log in and access the {{church_name}} management system.</p>
                <p style="margin: 30px 0;">
                  <a href="{{login_link}}" style="background-color: #2563eb; color: white; padding: 12px 24px; text-decoration: none; border-radius: 5px; display: inline-block;">Log In Now</a>
                </p>
                <p>Welcome aboard!</p>
                <p>Blessings,<br>{{church_name}} Team</p>
              </div>
            </body>
          </html>
        `,
        variables: {},
        is_active: true,
      },
      {
        template_type: "user_approved",
        notification_channel: "in_app" as const,
        subject: null,
        title: "Account Approved",
        body_template: "Your account has been approved by {{admin_name}}. You can now access the system.",
        html_template: null,
        variables: {},
        is_active: true,
      },
      // User Deactivated
      {
        template_type: "user_deactivated",
        notification_channel: "email" as const,
        subject: "Account Deactivated - {{church_name}}",
        title: null,
        body_template: "Hello {{full_name}},\n\nYour account has been deactivated by {{admin_name}}.\n\nIf you believe this is an error, please contact your administrator.\n\nBlessings,\n{{church_name}} Team",
        html_template: `
          <html>
            <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
              <div style="max-width: 600px; margin: 0 auto; padding: 20px;">
                <h2 style="color: #dc2626;">Account Deactivated</h2>
                <p>Hello {{full_name}},</p>
                <p>Your account has been deactivated by <strong>{{admin_name}}</strong>.</p>
                <p>If you believe this is an error, please contact your administrator.</p>
                <p>Blessings,<br>{{church_name}} Team</p>
              </div>
            </body>
          </html>
        `,
        variables: {},
        is_active: true,
      },
      {
        template_type: "user_deactivated",
        notification_channel: "in_app" as const,
        subject: null,
        title: "Account Deactivated",
        body_template: "Your account has been deactivated by {{admin_name}}.",
        html_template: null,
        variables: {},
        is_active: true,
      },
      // User Blocked
      {
        template_type: "user_blocked",
        notification_channel: "email" as const,
        subject: "Account Blocked - {{church_name}}",
        title: null,
        body_template: "Hello {{full_name}},\n\nYour account has been blocked by {{admin_name}}.\n\nIf you have questions about this action, please contact your administrator.\n\nBlessings,\n{{church_name}} Team",
        html_template: `
          <html>
            <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
              <div style="max-width: 600px; margin: 0 auto; padding: 20px;">
                <h2 style="color: #dc2626;">Account Blocked</h2>
                <p>Hello {{full_name}},</p>
                <p>Your account has been blocked by <strong>{{admin_name}}</strong>.</p>
                <p>If you have questions about this action, please contact your administrator.</p>
                <p>Blessings,<br>{{church_name}} Team</p>
              </div>
            </body>
          </html>
        `,
        variables: {},
        is_active: true,
      },
      {
        template_type: "user_blocked",
        notification_channel: "in_app" as const,
        subject: null,
        title: "Account Blocked",
        body_template: "Your account has been blocked by {{admin_name}}.",
        html_template: null,
        variables: {},
        is_active: true,
      },
    ]

    let totalCreated = 0

    for (const tenant of tenants) {
      console.log(`[Seed] Creating templates for tenant: ${tenant.name} (ID: ${tenant.id})`)

      for (const template of templates) {
        // Check if template already exists
        const existing = (await sql`
          SELECT id FROM notification_templates
          WHERE tenant_id = ${tenant.id}
            AND template_type = ${template.template_type}
            AND notification_channel = ${template.notification_channel}
          LIMIT 1
        `) as Array<{ id: number }>

        if (existing.length === 0) {
          await sql`
            INSERT INTO notification_templates (
              tenant_id, template_type, notification_channel,
              subject, title, body_template, html_template, variables, is_active
            )
            VALUES (
              ${tenant.id},
              ${template.template_type},
              ${template.notification_channel},
              ${template.subject || null},
              ${template.title || null},
              ${template.body_template},
              ${template.html_template || null},
              ${JSON.stringify(template.variables)}::jsonb,
              ${template.is_active}
            )
          `
          totalCreated++
        }
      }
    }

    console.log(`[Seed] ✅ Created ${totalCreated} notification template(s) across ${tenants.length} tenant(s).`)

    // Create default tenant notification settings if they don't exist
    for (const tenant of tenants) {
      const existingSettings = (await sql`
        SELECT id FROM tenant_notification_settings WHERE tenant_id = ${tenant.id} LIMIT 1
      `) as Array<{ id: number }>

      if (existingSettings.length === 0) {
        await sql`
          INSERT INTO tenant_notification_settings (
            tenant_id, email_enabled, push_enabled,
            notification_preferences, notification_frequency
          )
          VALUES (
            ${tenant.id},
            true,
            false,
            '{}'::jsonb,
            '{}'::jsonb
          )
        `
        console.log(`[Seed] Created default notification settings for tenant: ${tenant.name}`)
      }
    }

    console.log("[Seed] ✅ Notification template seeding completed!")
  } catch (error) {
    console.error("[Seed] Error seeding notification templates:", error)
    throw error
  }
}

// Run if executed directly
if (require.main === module) {
  seedNotificationTemplates()
    .then(() => {
      console.log("[Seed] Script completed successfully")
      process.exit(0)
    })
    .catch((error) => {
      console.error("[Seed] Script failed:", error)
      process.exit(1)
    })
}

export { seedNotificationTemplates }

