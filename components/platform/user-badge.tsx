"use client"

import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { LogOut, User, Shield, LayoutDashboard, Settings } from "lucide-react"
import { logout } from "@/app/actions/auth"
import { useRouter } from "next/navigation"
import Link from "next/link"
import type { User as UserType } from "@/lib/auth"
import Image from "next/image"

interface UserBadgeProps {
  user: UserType
}

export function UserBadge({ user }: UserBadgeProps) {
  const router = useRouter()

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

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" className="flex items-center gap-2 cursor-pointer">
          {user.avatar_url ? (
            <Image
              src={user.avatar_url}
              alt={user.full_name}
              width={32}
              height={32}
              className="h-8 w-8 rounded-full object-cover border-2 border-border"
            />
          ) : (
            <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center">
              <Shield className="h-4 w-4 text-primary" />
            </div>
          )}
          <div className="hidden md:flex flex-col items-start">
            <span className="text-sm font-medium">{user.full_name}</span>
            <span className="text-xs text-muted-foreground">
              {user.is_system_super_user ? "System Super User" : user.role || "User"}
            </span>
          </div>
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
        {user.is_system_super_user ? (
          <>
            <DropdownMenuItem asChild className="cursor-pointer">
              <Link href="/platform/tenants">
                <LayoutDashboard className="mr-2 h-4 w-4" />
                Platform Dashboard
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild className="cursor-pointer">
              <Link href="/platform/settings/profile">
                <User className="mr-2 h-4 w-4" />
                Profile
              </Link>
            </DropdownMenuItem>
          </>
        ) : (
          <>
            <DropdownMenuItem asChild className="cursor-pointer">
              <Link href="/dashboard">
                <LayoutDashboard className="mr-2 h-4 w-4" />
                Dashboard
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild className="cursor-pointer">
              <Link href="/dashboard/settings/profile">
                <User className="mr-2 h-4 w-4" />
                Profile
              </Link>
            </DropdownMenuItem>
          </>
        )}
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={handleLogout} className="cursor-pointer">
          <LogOut className="mr-2 h-4 w-4" />
          Logout
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

