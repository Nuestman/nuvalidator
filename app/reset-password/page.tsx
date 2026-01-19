import type React from "react"
import { Suspense } from "react"
import { getCurrentUser } from "@/lib/auth"
import { redirect } from "next/navigation"
import { ResetPasswordForm } from "@/components/reset-password-form"

export const dynamic = 'force-dynamic'

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string; email?: string }>
}) {
  const params = await searchParams
  const token = params.token
  const email = params.email

  // If token and email are not provided, redirect to forgot password
  if (!token || !email) {
    redirect("/forgot-password")
  }

  // If user is already logged in, redirect to dashboard
  const user = await getCurrentUser()
  if (user) {
    redirect("/dashboard")
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background via-primary/5 to-muted/30 p-4">
      <div className="w-full max-w-md">
        <Suspense fallback={
          <div className="animate-pulse space-y-4">
            <div className="h-64 bg-muted rounded-lg"></div>
          </div>
        }>
          <ResetPasswordForm token={token} email={email} />
        </Suspense>
      </div>
    </div>
  )
}

