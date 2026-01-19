import { getCurrentUser } from "@/lib/auth"
import { sql } from "@/lib/db"
import { redirect } from "next/navigation"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { ChangePasswordForm } from "@/components/change-password-form"
import { Manage2FAForm } from "@/components/manage-2fa-form"
import { ThemeSelector } from "@/components/theme-selector"
import { LogoUpload } from "@/components/logo-upload"
import { CurrencySelector } from "@/components/currency-selector"
import { Badge } from "@/components/ui/badge"
import { getSystemSettings } from "@/app/actions/settings"
import { getAppVersion } from "@/lib/version"
import { ConfigurationManager } from "@/components/configuration-manager"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { User, ArrowRight, Clock, Activity, Mail } from "lucide-react"
import Image from "next/image"

async function getUserProfileInfo(userId: number, tenantId: number) {
  // NuValidator doesn't have a members table - user info is in users table
  // Return null or minimal info if needed
  // Avatar URL might be stored in users table for system super users
  try {
    const result = await sql`
      SELECT 
        COALESCE(avatar_url, NULL) as avatar_url
      FROM users
      WHERE id = ${userId}
        AND (tenant_id = ${tenantId} OR tenant_id IS NULL)
      LIMIT 1
    ` as Array<{
      avatar_url: string | null
    }>

    return result[0] ? { avatar_url: result[0].avatar_url, phone: null, address: null, date_of_birth: null, membership_status: null, joined_date: null } : null
  } catch (error: any) {
    // If avatar_url column doesn't exist, return null
    return null
  }
}

async function getUserWithLastLogin(userId: number, tenantId: number) {
  try {
    // Get roles from user_roles table instead of role column
    const result = await sql`
      SELECT 
        u.id,
        u.email,
        u.full_name,
        u.is_active,
        COALESCE(u.last_login, NULL) as last_login,
        u.created_at,
        COALESCE(
          (SELECT string_agg(r.name, ', ' ORDER BY r.name)
           FROM user_roles ur
           JOIN roles r ON ur.role_id = r.id
           WHERE ur.user_id = u.id AND ur.tenant_id = ${tenantId}),
          'member'
        ) as role
      FROM users u
      WHERE u.id = ${userId}
        AND (u.tenant_id = ${tenantId} OR u.tenant_id IS NULL)
      LIMIT 1
    ` as Array<{
      id: number
      email: string
      full_name: string
      role: string
      is_active: boolean
      last_login: Date | string | null
      created_at: Date | string
    }>

    return result[0] || null
  } catch (error: any) {
    // If last_login column doesn't exist, query without it
    if (error?.code === "42703" || error?.message?.includes("last_login")) {
      const result = await sql`
        SELECT 
          u.id,
          u.email,
          u.full_name,
          u.is_active,
          u.created_at,
          COALESCE(
            (SELECT string_agg(r.name, ', ' ORDER BY r.name)
             FROM user_roles ur
             JOIN roles r ON ur.role_id = r.id
             WHERE ur.user_id = u.id AND ur.tenant_id = ${tenantId}),
            'member'
          ) as role
        FROM users u
        WHERE u.id = ${userId}
          AND (u.tenant_id = ${tenantId} OR u.tenant_id IS NULL)
        LIMIT 1
      ` as Array<{
        id: number
        email: string
        full_name: string
        role: string
        is_active: boolean
        created_at: Date | string
      }>

      return result[0] ? { ...result[0], last_login: null } : null
    }
    throw error
  }
}

async function getRecentUserActivities(userId: number, tenantId: number, limit = 5) {
  try {
    // NuValidator uses platform_audit_logs, but it's platform-level only
    // For tenant users, we don't have a tenant-scoped audit log table
    // Return empty array for now - can be enhanced later if needed
    return []
  } catch (error) {
    console.error("[Settings] Error fetching activities:", error)
    return []
  }
}

export default async function SettingsPage() {
  const user = await getCurrentUser()
  
  // Redirect to login if user is null (e.g., user or tenant was deleted)
  if (!user) {
    redirect("/login")
  }

  if (!user.tenant_id) {
    redirect("/login")
  }

  const systemSettings = await getSystemSettings()
  const appVersion = getAppVersion()
  const profileInfo = user?.id && user.tenant_id ? await getUserProfileInfo(user.id, user.tenant_id!) : null
  const userWithLogin = user?.id && user.tenant_id ? await getUserWithLastLogin(user.id, user.tenant_id) : null
  const recentActivities = user?.id && user.tenant_id ? await getRecentUserActivities(user.id, user.tenant_id, 5) : []

  return (
    <div className="max-w-6xl space-y-6">
      <div>
        <h1 className="text-2xl md:text-3xl font-bold tracking-tight">Settings</h1>
        <p className="text-muted-foreground">Manage your account settings and preferences</p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {/* Left Column: Account Information */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Account Information</CardTitle>
                <CardDescription>Your personal information and role</CardDescription>
              </div>
              <Link href="/dashboard/settings/profile">
                <Button variant="outline" size="sm" className="gap-2">
                  <User className="h-4 w-4" />
                  Manage Profile
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Avatar - Always show */}
            <div className="flex justify-center pb-4">
              {profileInfo?.avatar_url ? (
                <Image
                  src={profileInfo.avatar_url}
                  alt="Profile picture"
                  width={96}
                  height={96}
                  className="rounded-full object-cover border-2 border-border shadow-md"
                />
              ) : (
                <div className="h-24 w-24 rounded-full border-2 border-dashed border-muted-foreground/25 flex items-center justify-center bg-muted">
                  <User className="h-12 w-12 text-muted-foreground" />
                </div>
              )}
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium flex items-center gap-2">
                <User className="h-4 w-4" />
                Full Name
              </label>
              <p className="text-sm text-muted-foreground">{user!.full_name}</p>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium flex items-center gap-2">
                <Mail className="h-4 w-4" />
                Email Address
              </label>
              <p className="text-sm text-muted-foreground">{user!.email}</p>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Role</label>
              <div>
                <Badge className="capitalize">{user!.role.replace("_", " ")}</Badge>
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
                <Badge variant={user!.is_active ? "default" : "secondary"}>
                  {user!.is_active ? "Active" : "Inactive"}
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
                  Recent Activities
                </label>
                <div className="space-y-1">
                  {recentActivities.map((activity, idx) => (
                    <div key={idx} className="text-xs text-muted-foreground">
                      <span className="font-medium">{activity.action}</span> on {activity.table_name}
                      {activity.record_id && <span> #{activity.record_id}</span>}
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
              <CardDescription>Update your account password</CardDescription>
            </CardHeader>
            <CardContent>
              <ChangePasswordForm userId={user!.id} />
            </CardContent>
          </Card>

          {/* Second Row: 2FA Settings */}
          <Card>
            <CardHeader>
              <CardTitle>Two-Factor Authentication</CardTitle>
              <CardDescription>
                Add an extra layer of security to your account with two-factor authentication
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Manage2FAForm />
            </CardContent>
          </Card>
        </div>
      </div>

      {user!.role === "admin" && (
        <>
          <Card>
            <CardHeader>
              <CardTitle>System Configuration</CardTitle>
              <CardDescription>Customize system appearance and settings (Admin Only)</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid gap-6 md:grid-cols-2">
                {/* Left Column: Logo Upload and Currency (stacked) */}
                <div className="space-y-6">
                  <LogoUpload currentLogoUrl={('church_logo_url' in systemSettings ? systemSettings.church_logo_url : undefined) || undefined} />
                  <CurrencySelector currentCurrency={systemSettings.currency || "USD"} />
                </div>
                {/* Right Column: Color Theme */}
                <div>
                  <ThemeSelector currentTheme={systemSettings.theme || "default"} />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Configuration Management</CardTitle>
              <CardDescription>
                Manage system-wide configurations including categories, types, and roles (Admin Only)
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ConfigurationManager
                type="user_roles"
                title="User Roles"
                description="Manage user roles and permissions"
              />
            </CardContent>
          </Card>
        </>
      )}

      <Card>
        <CardHeader>
          <CardTitle>System Information</CardTitle>
          <CardDescription>About NuValidator</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <label className="text-sm font-medium">Version</label>
            <p className="text-sm text-muted-foreground">v{appVersion}</p>
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">Features</label>
            <ul className="text-sm text-muted-foreground list-disc list-inside space-y-1">
              <li>Multi-tenant Product Validation</li>
              <li>Customer Interview Management</li>
              <li>Online Form Submissions</li>
              <li>Validation Analytics and Insights</li>
              <li>Role-based Access Control (RBAC)</li>
              <li>Complete Audit Trail</li>
              <li>Early Launch Interest Tracking</li>
              <li>Product Launch Management</li>
            </ul>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
