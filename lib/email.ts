/**
 * Email Service using Gmail SMTP
 * 
 * This service handles sending emails via Gmail SMTP.
 * Configure SMTP settings in .env.local:
 * - SMTP_HOST=smtp.gmail.com
 * - SMTP_PORT=587
 * - SMTP_SECURE=false
 * - SMTP_USER=your-email@gmail.com
 * - SMTP_PASSWORD=your-app-password
 * - SMTP_FROM_NAME=Church Management System
 * - SMTP_FROM_EMAIL=your-email@gmail.com
 */

import nodemailer from "nodemailer"

interface EmailOptions {
  to: string
  subject: string
  text: string
  html?: string
  from?: string
  fromName?: string
}

/**
 * Create and return a nodemailer transporter
 */
function createTransporter() {
  const host = process.env.SMTP_HOST || "smtp.gmail.com"
  const port = Number.parseInt(process.env.SMTP_PORT || "587")
  const secure = process.env.SMTP_SECURE === "true"
  const user = process.env.SMTP_USER
  const password = process.env.SMTP_PASSWORD

  if (!user || !password) {
    throw new Error(
      "SMTP credentials not configured. Please set SMTP_USER and SMTP_PASSWORD in .env.local"
    )
  }

  return nodemailer.createTransport({
    host,
    port,
    secure,
    auth: {
      user,
      pass: password,
    },
  })
}

/**
 * Send an email
 */
export async function sendEmail(options: EmailOptions): Promise<{ success: boolean; error?: string }> {
  try {
    console.log(`[Email] Preparing to send email to: ${options.to}`)
    
    const transporter = createTransporter()

    const fromName = options.fromName || process.env.SMTP_FROM_NAME || "Church Management System"
    const fromEmail = options.from || process.env.SMTP_FROM_EMAIL || process.env.SMTP_USER

    if (!fromEmail) {
      console.error("[Email] ❌ From email address not configured")
      return { success: false, error: "From email address not configured" }
    }

    const mailOptions = {
      from: `${fromName} <${fromEmail}>`,
      to: options.to,
      subject: options.subject,
      text: options.text,
      html: options.html || options.text,
    }

    console.log(`[Email] Sending email via SMTP (${process.env.SMTP_HOST}:${process.env.SMTP_PORT})...`)
    const info = await transporter.sendMail(mailOptions)
    
    console.log(`[Email] ✅ Email sent successfully to ${options.to}`)
    console.log(`[Email] Message ID: ${info.messageId}`)
    console.log(`[Email] Response: ${info.response}`)
    
    return { success: true }
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : "Unknown error sending email"
    const errorDetails = error instanceof Error && (error as any).code ? ` (Code: ${(error as any).code})` : ""
    
    console.error(`[Email] ❌ Failed to send email to ${options.to}`)
    console.error(`[Email] Error: ${errorMessage}${errorDetails}`)
    
    if (error instanceof Error && (error as any).responseCode) {
      console.error(`[Email] Response Code: ${(error as any).responseCode}`)
    }
    if (error instanceof Error && (error as any).response) {
      console.error(`[Email] SMTP Response: ${(error as any).response}`)
    }
    
    return {
      success: false,
      error: errorMessage,
    }
  }
}

/**
 * Verify SMTP connection
 */
export async function verifySMTPConnection(): Promise<boolean> {
  try {
    const transporter = createTransporter()
    await transporter.verify()
    return true
  } catch (error) {
    console.error("[Email] SMTP verification failed:", error)
    return false
  }
}



