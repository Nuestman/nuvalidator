import type React from "react"
import { getCurrentUser } from "@/lib/auth"
import { redirect } from "next/navigation"
import Link from "next/link"
import { PlatformNav } from "@/components/platform/platform-nav"
import { UserBadge } from "@/components/platform/user-badge"
import { Building2 } from "lucide-react"
import { getPlatformSettings } from "@/app/actions/platform-settings"
import Image from "next/image"

// Force dynamic rendering
export const dynamic = 'force-dynamic'

export default async function PlatformLayout({ children }: { children: React.ReactNode }) {
  // First check if user is logged in
  const user = await getCurrentUser()
  if (!user) {
    // Not logged in, redirect to login
    redirect("/login")
  }

  // Then check if user is system super user
  if (!user.is_system_super_user) {
    // Not a system super user, redirect to dashboard
    redirect("/dashboard")
  }

  // 2FA is optional - no requirement check needed

  const platformSettings = await getPlatformSettings()
  const platformLogo = ('church_logo_url' in platformSettings ? platformSettings.church_logo_url : undefined) || undefined

  return (
    <div className="min-h-screen bg-background">
      {/* Desktop Header */}
      <header className="hidden lg:flex items-center justify-between h-16 px-6 border-b bg-card sticky top-0 z-50 w-full">
        <Link href="/" className="flex items-center gap-4 cursor-pointer hover:opacity-80 transition-opacity">
          {platformLogo ? (
            <Image
              src={platformLogo}
              alt="Platform Logo"
              width={40}
              height={40}
              className="object-contain"
            />
          ) : (
            <Image
              src="/images/logos/default_logo.png"
              alt="Platform Logo"
              width={40}
              height={40}
              className="object-contain"
            />
          )}
          <div>
            <h1 className="font-semibold text-lg">Platform Admin</h1>
            <p className="text-xs text-muted-foreground">System Control Plane</p>
          </div>
        </Link>
        <UserBadge user={user} />
      </header>

      <div className="flex relative">
        <PlatformNav user={user} />

        {/* Main Content */}
        <main className="flex-1 w-full lg:pl-64 pt-16 lg:pt-0 min-w-0">
          <div className="p-4 lg:p-6 lg:p-8">
            <div className="max-w-7xl mx-auto">
              {children}
            </div>
          </div>
        </main>
      </div>
    </div>
  )
}

