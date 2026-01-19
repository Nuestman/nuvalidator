"use client"

import type React from "react"

import { useEffect } from "react"

export function ThemeProvider({ children, theme }: { children: React.ReactNode; theme: string }) {
  useEffect(() => {
    const root = document.documentElement
    root.className = theme === "default" ? "" : `theme-${theme}`
  }, [theme])

  return <>{children}</>
}
