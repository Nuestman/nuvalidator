"use client"

import { useState } from "react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet"
import {
  LayoutDashboard,
  Users,
  Settings,
  Menu,
  Church,
  LogOut,
  UserCog,
  Package,
} from "lucide-react"
import { logout } from "@/app/actions/auth"
import type { User } from "@/lib/auth"
import { cn } from "@/lib/utils"
import { NotificationBell } from "@/components/notification-bell"

interface DashboardNavProps {
  user: User
  appVersion?: string
  churchLogoUrl?: string
  organizationName?: string
}

const navItems = [
  {
    href: "/dashboard",
    label: "Overview",
    icon: LayoutDashboard,
    roles: ["admin", "finance_manager", "treasurer", "member"],
  },
  {
    href: "/dashboard/products",
    label: "Products",
    icon: Package,
    roles: ["admin", "finance_manager", "treasurer", "member"],
  },
  { href: "/dashboard/users", label: "User Management", icon: UserCog, roles: ["admin"] },
  {
    href: "/dashboard/settings",
    label: "Settings",
    icon: Settings,
    roles: ["admin", "finance_manager", "treasurer", "member"],
  },
]

export function DashboardNav({ user, appVersion, churchLogoUrl, organizationName = "Church Management" }: DashboardNavProps) {
  const pathname = usePathname()
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [logoError, setLogoError] = useState(false)

  const filteredNavItems = navItems.filter((item) => item.roles.includes(user.role))
  
  const defaultLogoPath = "/images/logos/default_logo.png"
  const displayLogo = churchLogoUrl || (!logoError ? defaultLogoPath : null)

  async function handleLogout() {
    try {
      const result = await logout()
      if (result?.success) {
        router.push(result.redirect || "/login")
        router.refresh()
      }
    } catch (err) {
      // Ignore NEXT_REDIRECT errors as they're expected behavior
      if (err instanceof Error && err.message === "NEXT_REDIRECT") {
        return
      }
      // If redirect still happened, navigate manually
      router.push("/login")
      router.refresh()
    }
  }

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 border-r bg-card">
        <Link href="/" className="flex items-center gap-2 h-16 px-6 border-b cursor-pointer hover:bg-accent/50 transition-colors">
          {displayLogo ? (
            <img 
              src={displayLogo} 
              alt="Church Logo" 
              className="h-8 w-8 rounded-lg object-contain"
              onError={() => setLogoError(true)}
            />
          ) : (
            <div className="h-8 w-8 rounded-lg bg-primary/10 flex items-center justify-center">
              <Church className="h-5 w-5 text-primary" />
            </div>
          )}
          <div>
            <h2 className="font-semibold text-sm">{organizationName}</h2>
            <p className="text-xs text-muted-foreground">ChurchMGT System</p>
          </div>
        </Link>

        <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
          {filteredNavItems.map((item) => {
            const Icon = item.icon
            const isActive = pathname === item.href
            return (
              <Link key={item.href} href={item.href}>
                <Button
                  variant={isActive ? "secondary" : "ghost"}
                  className={cn(
                    "w-full justify-start gap-3",
                    isActive 
                      ? "bg-accent text-accent-foreground font-medium" 
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </Button>
              </Link>
            )
          })}
        </nav>

        <div className="p-4 border-t space-y-2">
          <div className="px-3 py-2">
            <p className="text-sm font-medium">{user.full_name}</p>
            <p className="text-xs text-muted-foreground capitalize">{user.role.replace("_", " ")}</p>
          </div>
          {appVersion && (
            <div className="px-3 py-1">
              <p className="text-xs text-muted-foreground">v{appVersion}</p>
            </div>
          )}
          <Button
            type="button"
            variant="ghost"
            className="w-full justify-start gap-3"
            onClick={handleLogout}
          >
            <LogOut className="h-4 w-4" />
            Logout
          </Button>
        </div>
      </aside>

      {/* Mobile Header */}
      <header className="lg:hidden flex items-center justify-between h-16 px-4 border-b bg-card sticky top-0 z-50">
        <Link href="/" className="flex items-center gap-2 cursor-pointer hover:opacity-80 transition-opacity">
          {displayLogo ? (
            <img 
              src={displayLogo} 
              alt="Church Logo" 
              className="h-8 w-8 rounded-lg object-contain"
              onError={() => setLogoError(true)}
            />
          ) : (
            <div className="h-8 w-8 rounded-lg bg-primary/10 flex items-center justify-center">
              <Church className="h-5 w-5 text-primary" />
            </div>
          )}
          <div>
            <h2 className="font-semibold text-sm">{organizationName}</h2>
          </div>
        </Link>
        <NotificationBell />

        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger asChild>
            <Button variant="ghost" size="icon">
              <Menu className="h-5 w-5" />
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="w-64 p-0 flex flex-col">
            <SheetTitle className="sr-only">Navigation Menu</SheetTitle>
            <Link href="/" className="flex items-center gap-2 h-16 px-6 border-b flex-shrink-0 cursor-pointer hover:bg-accent/50 transition-colors">
              {displayLogo ? (
                <img 
                  src={displayLogo} 
                  alt="Church Logo" 
                  className="h-8 w-8 rounded-lg object-contain"
                  onError={() => setLogoError(true)}
                />
              ) : (
                <div className="h-8 w-8 rounded-lg bg-primary/10 flex items-center justify-center">
                  <Church className="h-5 w-5 text-primary" />
                </div>
              )}
              <div>
                <h2 className="font-semibold text-sm">{organizationName}</h2>
                <p className="text-xs text-muted-foreground">Financial System</p>
              </div>
            </Link>

            <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
              {filteredNavItems.map((item) => {
                const Icon = item.icon
                const isActive = pathname === item.href
                return (
                  <Link key={item.href} href={item.href} onClick={() => setOpen(false)}>
                    <Button
                      variant={isActive ? "secondary" : "ghost"}
                      className={cn(
                        "w-full justify-start gap-3",
                        isActive 
                          ? "bg-accent text-accent-foreground font-medium" 
                          : "text-muted-foreground hover:text-foreground"
                      )}
                    >
                      <Icon className="h-4 w-4" />
                      {item.label}
                    </Button>
                  </Link>
                )
              })}
            </nav>

            <div className="p-4 border-t space-y-2 flex-shrink-0">
              <div className="px-3 py-2">
                <p className="text-sm font-medium">{user.full_name}</p>
                <p className="text-xs text-muted-foreground capitalize">{user.role.replace("_", " ")}</p>
              </div>
              {appVersion && (
                <div className="px-3 py-1">
                  <p className="text-xs text-muted-foreground">v{appVersion}</p>
                </div>
              )}
              <Button
                type="button"
                variant="ghost"
                className="w-full justify-start gap-3"
                onClick={handleLogout}
              >
                <LogOut className="h-4 w-4" />
                Logout
              </Button>
            </div>
          </SheetContent>
        </Sheet>
      </header>
    </>
  )
}
