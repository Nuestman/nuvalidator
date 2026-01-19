import { getCurrentUser } from "@/lib/auth"
import { redirect } from "next/navigation"
import { RegisterOrganizationForm } from "@/components/register-organization-form"

// Force dynamic rendering since we use cookies for authentication
export const dynamic = 'force-dynamic'

export default async function RegisterOrganizationPage() {
  const user = await getCurrentUser()

  if (user) {
    redirect("/dashboard")
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background via-primary/5 to-muted/30 p-4 relative overflow-hidden">
      {/* Decorative background elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-primary/5 rounded-full blur-3xl"></div>
        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-primary/5 rounded-full blur-3xl"></div>
      </div>
      <div className="relative z-10 w-full flex items-center justify-center">
        <RegisterOrganizationForm />
      </div>
    </div>
  )
}

