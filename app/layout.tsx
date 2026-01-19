import type React from "react"
import type { Metadata } from "next"
import { Geist, Geist_Mono } from "next/font/google"
import { Analytics } from "@vercel/analytics/next"
import { ThemeProvider } from "@/components/theme-provider"
import { ToastProvider } from "@/components/toast-provider"
import { getPlatformSettings } from "@/app/actions/platform-settings"
import "./globals.css"

const _geist = Geist({ subsets: ["latin"] })
const _geistMono = Geist_Mono({ subsets: ["latin"] })

export const metadata: Metadata = {
  title: "NuValidator - Customer Validation Platform",
  description: "SaaS platform for product discovery, customer validation, and market research",
  authors: [{ name: "Numan Usman" }],
  icons: {
    icon: [
      {
        url: "/favicon.ico",
        sizes: "any",
      },
      {
        url: "/favicon-16x16.png",
        sizes: "16x16",
        type: "image/png",
      },
      {
        url: "/favicon-32x32.png",
        sizes: "32x32",
        type: "image/png",
      },
    ],
    apple: "/apple-touch-icon.png",
    other: [
      {
        rel: "manifest",
        url: "/site.webmanifest",
      },
    ],
  },
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  let systemSettings
  try {
    // Use platform-level settings for frontend (affects landing pages, login, etc.)
    systemSettings = await getPlatformSettings()
  } catch {
    // If not a platform admin or error, use default theme
    systemSettings = { theme: "default" }
  }

  return (
    <html lang="en">
      <body className={`font-sans antialiased`}>
        <ThemeProvider theme={systemSettings.theme || "default"}>
          {children}
          <ToastProvider />
        </ThemeProvider>
        <Analytics />
      </body>
    </html>
  )
}

