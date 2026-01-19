"use client"

import { useState } from "react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet"
import { Building2, Users, FileText, LogOut, Menu, User, Shield, Settings, Database, ClipboardCheck, Package } from "lucide-react"
import { logout } from "@/app/actions/auth"
import type { User as UserType } from "@/lib/auth"
import { cn } from "@/lib/utils"
import { getAppVersion } from "@/lib/version"

interface PlatformNavProps {
  user: UserType
}

export function PlatformNav({ user }: PlatformNavProps) {
  const pathname = usePathname()
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const appVersion = getAppVersion()

  async function handleLogout() {
    try {
      const result = await logout()
      if (result?.success) {
        router.push(result.redirect || "/login")
        router.refresh()
      }
    } catch (err) {
      if (err instanceof Error && err.message === "NEXT_REDIRECT") {
        return
      }
      router.push("/login")
      router.refresh()
    }
  }

  const navItems = [
    {
      href: "/platform/products",
      label: "Products",
      icon: Package,
    },
    {
      href: "/platform/validation",
      label: "Validation",
      icon: ClipboardCheck,
    },
    {
      href: "/platform/tenants",
      label: "Tenants",
      icon: Building2,
    },
    {
      href: "/platform/admin-users",
      label: "Platform Admins",
      icon: Users,
    },
    {
      href: "/platform/database",
      label: "Database",
      icon: Database,
    },
    {
      href: "/platform/audit",
      label: "Audit Logs",
      icon: FileText,
    },
    {
      href: "/platform/settings",
      label: "Settings",
      icon: Settings,
    },
  ]

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 lg:left-0 lg:top-0 border-r bg-card z-40">
        <div className="flex items-center gap-2 h-16 px-6 border-b">
          <Building2 className="h-6 w-6 text-primary" />
          <div>
            <h2 className="font-semibold text-sm">Platform Admin</h2>
            <p className="text-xs text-muted-foreground">System Control Plane</p>
          </div>
        </div>

        <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon
            const isActive = pathname === item.href
            return (
              <Link key={item.href} href={item.href}>
                <Button
                  variant={isActive ? "secondary" : "ghost"}
                  className={cn(
                    "w-full justify-start gap-3 cursor-pointer",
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
            <p className="text-xs text-muted-foreground">System Super User</p>
          </div>
          {appVersion && (
            <div className="px-3 py-1">
              <p className="text-xs text-muted-foreground">v{appVersion}</p>
            </div>
          )}
          <Button
            type="button"
            variant="ghost"
            className="w-full justify-start gap-3 cursor-pointer"
            onClick={handleLogout}
          >
            <LogOut className="h-4 w-4" />
            Logout
          </Button>
        </div>
      </aside>

      {/* Mobile Header */}
      <header className="lg:hidden flex items-center justify-between h-16 px-4 border-b bg-card fixed top-0 left-0 right-0 z-50 w-full">
        <div className="flex items-center gap-2">
          <Building2 className="h-6 w-6 text-primary" />
          <div>
            <h2 className="font-semibold text-sm">Platform Admin</h2>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="cursor-pointer">
                <User className="h-5 w-5" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuLabel>
                <div className="flex flex-col space-y-1">
                  <p className="text-sm font-medium">{user.full_name}</p>
                  <p className="text-xs text-muted-foreground">{user.email}</p>
                </div>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={handleLogout} className="cursor-pointer">
                <LogOut className="mr-2 h-4 w-4" />
                Logout
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="cursor-pointer">
                <Menu className="h-5 w-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-64 p-0 flex flex-col">
              <div className="flex items-center gap-2 h-16 px-6 border-b flex-shrink-0">
                <Building2 className="h-6 w-6 text-primary" />
                <div>
                  <h2 className="font-semibold text-sm">Platform Admin</h2>
                  <p className="text-xs text-muted-foreground">System Control Plane</p>
                </div>
              </div>

              <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
                {navItems.map((item) => {
                  const Icon = item.icon
                  const isActive = pathname === item.href
                  return (
                    <Link key={item.href} href={item.href} onClick={() => setOpen(false)}>
                      <Button
                        variant={isActive ? "secondary" : "ghost"}
                        className={cn(
                          "w-full justify-start gap-3 cursor-pointer",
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
                  <p className="text-xs text-muted-foreground">System Super User</p>
                </div>
                {appVersion && (
                  <div className="px-3 py-1">
                    <p className="text-xs text-muted-foreground">v{appVersion}</p>
                  </div>
                )}
                <Button
                  type="button"
                  variant="ghost"
                  className="w-full justify-start gap-3 cursor-pointer"
                  onClick={handleLogout}
                >
                  <LogOut className="h-4 w-4" />
                  Logout
                </Button>
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </header>
    </>
  )
}

