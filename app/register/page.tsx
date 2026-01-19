import { getCurrentUser } from "@/lib/auth"
import { redirect } from "next/navigation"

// Force dynamic rendering since we use cookies for authentication
export const dynamic = 'force-dynamic'

export default async function RegisterPage() {
  const user = await getCurrentUser()

  if (user) {
    redirect("/dashboard")
  }

  // Redirect to organization registration (tenant registration is the default)
  redirect("/register-organization")
}

