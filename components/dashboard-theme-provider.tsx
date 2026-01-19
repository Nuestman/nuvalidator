"use client"

import { useEffect } from "react"

interface DashboardThemeProviderProps {
  children: React.ReactNode
  theme: string
}

export function DashboardThemeProvider({ children, theme }: DashboardThemeProviderProps) {
  useEffect(() => {
    // Apply tenant-specific theme to dashboard only
    // This does NOT affect frontend pages (login, landing, etc.)
    const root = document.documentElement
    root.className = theme === "default" ? "" : `theme-${theme}`
  }, [theme])

  return <>{children}</>
}


