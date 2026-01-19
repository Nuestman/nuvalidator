import type React from "react"
import { Suspense } from "react"
import { getCurrentUser } from "@/lib/auth"
import { redirect } from "next/navigation"
import { VerifyEmailForm } from "@/components/verify-email-form"

export const dynamic = 'force-dynamic'

export default async function VerifyEmailPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>
}) {
  const user = await getCurrentUser()
  
  // If not logged in, redirect to login
  if (!user) {
    redirect("/login")
  }

  const params = await searchParams
  const token = params.token

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background via-primary/5 to-muted/30 p-4">
      <div className="w-full max-w-md">
        <Suspense fallback={
          <div className="animate-pulse space-y-4">
            <div className="h-64 bg-muted rounded-lg"></div>
          </div>
        }>
          <VerifyEmailForm token={token} userEmail={user.email} />
        </Suspense>
      </div>
    </div>
  )
}

