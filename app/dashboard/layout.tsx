import type React from "react"
import { getCurrentUser } from "@/lib/auth"
import { redirect } from "next/navigation"
import { DashboardNav } from "@/components/dashboard-nav"
import { getAppVersion } from "@/lib/version"
import { getSystemSettings } from "@/app/actions/settings"
import { DashboardThemeProvider } from "@/components/dashboard-theme-provider"
import { sql } from "@/lib/db"

// Force dynamic rendering for all dashboard pages since they use authentication
export const dynamic = 'force-dynamic'

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser()

  if (!user) {
    redirect("/login")
  }

  // System super users should use platform admin, not dashboard
  if (user.is_system_super_user) {
    redirect("/platform/tenants")
  }

  const appVersion = getAppVersion()
  const settings = await getSystemSettings()

  // Check if email is verified and user is active
  const userWithStatus = await sql`
    SELECT email_verified, is_active FROM users WHERE id = ${user.id} LIMIT 1
  ` as Array<{ email_verified: boolean | null; is_active: boolean }>
  
  const userStatus = userWithStatus[0]
  const isVerified = userStatus?.email_verified ?? false
  const isActive = userStatus?.is_active ?? false
  
  if (!isVerified) {
    redirect("/verify-email")
  }
  
  if (!isActive) {
    redirect("/pending-approval")
  }

  // Get organization name - prefer church_name from system_settings, fallback to tenant name
  let organizationName = "Church Management"
  if (user.tenant_id) {
    const churchName = ('church_name' in settings && settings.church_name) ? settings.church_name : null
    if (churchName) {
      organizationName = churchName
    } else {
      // Fallback to tenant name
      const tenantResult = await sql`
        SELECT name FROM tenants WHERE id = ${user.tenant_id} LIMIT 1
      ` as Array<{ name: string }>
      if (tenantResult.length > 0 && tenantResult[0].name) {
        organizationName = tenantResult[0].name
      }
    }
  }

  return (
    <DashboardThemeProvider theme={settings.theme || "default"}>
      <div className="min-h-screen bg-background">
        <DashboardNav 
          user={user} 
          appVersion={appVersion} 
          churchLogoUrl={('church_logo_url' in settings ? settings.church_logo_url : undefined) || undefined}
          organizationName={organizationName}
        />
        <main className="lg:pl-64">
          <div className="p-6 lg:p-8">{children}</div>
        </main>
      </div>
    </DashboardThemeProvider>
  )
}
