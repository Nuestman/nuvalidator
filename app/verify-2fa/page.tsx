import { getCurrentUser } from "@/lib/auth"
import { redirect } from "next/navigation"
import { Verify2FAForm } from "@/components/verify-2fa-form"

export const dynamic = 'force-dynamic'

export default async function Verify2FAPage({
  searchParams,
}: {
  searchParams: Promise<{ userId?: string }>
}) {
  const params = await searchParams
  const userId = params.userId ? parseInt(params.userId, 10) : null

  if (!userId || isNaN(userId)) {
    redirect("/login")
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background via-primary/5 to-muted/30 p-4 relative overflow-hidden">
      {/* Decorative background elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-primary/5 rounded-full blur-3xl"></div>
        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-primary/5 rounded-full blur-3xl"></div>
      </div>
      <div className="relative z-10 w-full flex items-center justify-center">
        <Verify2FAForm userId={userId} />
      </div>
    </div>
  )
}

