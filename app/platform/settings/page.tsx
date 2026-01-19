import { getCurrentUser } from "@/lib/auth"
import { sql } from "@/lib/db"
import { redirect } from "next/navigation"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { ChangePasswordForm } from "@/components/change-password-form"
import { Manage2FAForm } from "@/components/manage-2fa-form"
import { PlatformThemeSelector } from "@/components/platform/platform-theme-selector"
import { PlatformLogoUpload } from "@/components/platform/platform-logo-upload"
import { PlatformCurrencySelector } from "@/components/platform/platform-currency-selector"
import { Badge } from "@/components/ui/badge"
import { getPlatformSettings } from "@/app/actions/platform-settings"
import { getAppVersion } from "@/lib/version"
import { User, Mail, Shield, Clock, Activity, ArrowRight } from "lucide-react"
import Image from "next/image"
import Link from "next/link"
import { Button } from "@/components/ui/button"

async function getUserWithLastLogin(userId: number) {
  try {
    const result = await sql`
      SELECT 
        id,
        email,
        full_name,
        is_active,
        COALESCE(last_login, NULL) as last_login,
        created_at
      FROM users
      WHERE id = ${userId}
      LIMIT 1
    ` as Array<{
      id: number
      email: string
      full_name: string
      is_active: boolean
      last_login: Date | string | null
      created_at: Date | string
    }>

    return result[0] || null
  } catch (error: any) {
    if (error?.code === "42703" || error?.message?.includes("last_login")) {
      const result = await sql`
        SELECT id, email, full_name, is_active, created_at
        FROM users
        WHERE id = ${userId}
        LIMIT 1
      ` as Array<{
        id: number
        email: string
        full_name: string
        is_active: boolean
        created_at: Date | string
      }>

      return result[0] ? { ...result[0], last_login: null } : null
    }
    throw error
  }
}

async function getRecentPlatformActivities(userId: number, limit = 5) {
  try {
    const result = await sql`
      SELECT 
        action,
        target_type,
        target_id,
        created_at
      FROM platform_audit_logs
      WHERE system_user_id = ${userId}
      ORDER BY created_at DESC
      LIMIT ${limit}
    ` as Array<{
      action: string
      target_type: string
      target_id: number | null
      created_at: Date | string
    }>

    return result
  } catch (error) {
    console.error("[PlatformSettings] Error fetching activities:", error)
    return []
  }
}

export default async function PlatformSettingsPage() {
  const user = await getCurrentUser()
  
  if (!user) {
    redirect("/login")
  }

  if (!user.is_system_super_user) {
    redirect("/dashboard")
  }

  const platformSettings = await getPlatformSettings()
  const appVersion = getAppVersion()
  const userWithLogin = await getUserWithLastLogin(user.id)
  const recentActivities = await getRecentPlatformActivities(user.id, 5)

  return (
    <div className="max-w-6xl space-y-6">
      <div>
        <h1 className="text-2xl md:text-3xl font-bold tracking-tight">Platform Settings</h1>
        <p className="text-muted-foreground">Manage platform-wide settings and your account</p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {/* Left Column: Account Information */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Account Information</CardTitle>
                <CardDescription>Your platform administrator profile</CardDescription>
              </div>
              <Link href="/platform/settings/profile">
                <Button variant="outline" size="sm" className="gap-2 cursor-pointer">
                  <User className="h-4 w-4" />
                  Manage Profile
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex justify-center pb-4">
              {user.avatar_url ? (
                <Image
                  src={user.avatar_url}
                  alt={user.full_name}
                  width={96}
                  height={96}
                  className="h-24 w-24 rounded-full object-cover border-2 border-border shadow-md"
                />
              ) : (
                <div className="h-24 w-24 rounded-full border-2 border-dashed border-muted-foreground/25 flex items-center justify-center bg-muted">
                  <Shield className="h-12 w-12 text-muted-foreground" />
                </div>
              )}
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium flex items-center gap-2">
                <User className="h-4 w-4" />
                Full Name
              </label>
              <p className="text-sm text-muted-foreground">{user.full_name}</p>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium flex items-center gap-2">
                <Mail className="h-4 w-4" />
                Email Address
              </label>
              <p className="text-sm text-muted-foreground">{user.email}</p>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Role</label>
              <div>
                <Badge className="bg-purple-600">
                  <Shield className="h-3 w-3 mr-1" />
                  System Super User
                </Badge>
              </div>
            </div>

            {userWithLogin?.last_login && (
              <div className="space-y-2">
                <label className="text-sm font-medium flex items-center gap-2">
                  <Clock className="h-4 w-4" />
                  Last Login
                </label>
                <p className="text-sm text-muted-foreground">
                  {new Date(userWithLogin.last_login).toLocaleString("en-US", {
                    year: "numeric",
                    month: "long",
                    day: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </p>
              </div>
            )}
            <div className="space-y-2">
              <label className="text-sm font-medium">Account Status</label>
              <div>
                <Badge variant={user.is_active ? "default" : "secondary"}>
                  {user.is_active ? "Active" : "Inactive"}
                </Badge>
              </div>
            </div>
            {userWithLogin?.created_at && (
              <div className="space-y-2">
                <label className="text-sm font-medium">Account Created</label>
                <p className="text-sm text-muted-foreground">
                  {new Date(userWithLogin.created_at).toLocaleDateString("en-US", {
                    year: "numeric",
                    month: "long",
                    day: "numeric",
                  })}
                </p>
              </div>
            )}
            {recentActivities.length > 0 && (
              <div className="space-y-2 pt-2 border-t">
                <label className="text-sm font-medium flex items-center gap-2">
                  <Activity className="h-4 w-4" />
                  Recent Platform Activities
                </label>
                <div className="space-y-1">
                  {recentActivities.map((activity, idx) => (
                    <div key={idx} className="text-xs text-muted-foreground">
                      <span className="font-medium">{activity.action}</span> on {activity.target_type}
                      {activity.target_id && <span> #{activity.target_id}</span>}
                      <span className="ml-2">
                        {new Date(activity.created_at).toLocaleDateString("en-US", {
                          month: "short",
                          day: "numeric",
                        })}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Right Column: 2-row layout */}
        <div className="space-y-6">
          {/* Top Row: Change Password */}
          <Card>
            <CardHeader>
              <CardTitle>Change Password</CardTitle>
              <CardDescription>Update your platform administrator password</CardDescription>
            </CardHeader>
            <CardContent>
              <ChangePasswordForm userId={user.id} />
            </CardContent>
          </Card>

          {/* Second Row: 2FA Settings */}
          <Card className="border border-border">
            <CardHeader>
              <div className="flex items-center gap-2">
                <Shield className="h-5 w-5 text-primary" />
                <CardTitle>Two-Factor Authentication</CardTitle>
              </div>
              <CardDescription>
                Add an extra layer of security to your account with two-factor authentication (optional)
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Manage2FAForm />
            </CardContent>
          </Card>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Platform Configuration</CardTitle>
          <CardDescription>
            Customize platform-wide appearance and settings. These settings affect frontend pages and dashboard defaults for all tenants.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-6 md:grid-cols-2">
            <div className="space-y-6">
              <PlatformLogoUpload currentLogoUrl={('church_logo_url' in platformSettings ? platformSettings.church_logo_url : undefined) || undefined} />
              <PlatformCurrencySelector currentCurrency={platformSettings.currency || "USD"} />
            </div>
            <div>
              <PlatformThemeSelector currentTheme={platformSettings.theme || "default"} />
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Platform Information</CardTitle>
          <CardDescription>About the Church Management System Platform</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <label className="text-sm font-medium">Version</label>
            <p className="text-sm text-muted-foreground">v{appVersion}</p>
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">Platform Features</label>
            <ul className="text-sm text-muted-foreground list-disc list-inside space-y-1">
              <li>Multi-Tenant Architecture</li>
              <li>Platform Administration</li>
              <li>Tenant Lifecycle Management</li>
              <li>System-Wide Audit Logging</li>
              <li>Role-Based Access Control (RBAC)</li>
              <li>Financial Management</li>
              <li>Member Management</li>
              <li>Event and Ministry Management</li>
            </ul>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}


