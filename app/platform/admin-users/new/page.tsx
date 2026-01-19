import { getCurrentUser } from "@/lib/auth"
import { redirect } from "next/navigation"
import { CreatePlatformAdminForm } from "@/components/platform/create-platform-admin-form"

export const dynamic = 'force-dynamic'

export default async function CreatePlatformAdminPage() {
  // Only existing system super users can create new ones
  const user = await getCurrentUser()
  if (!user) {
    redirect("/login")
  }
  if (!user.is_system_super_user) {
    redirect("/platform/tenants")
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Create Platform Admin</h1>
        <p className="text-muted-foreground mt-2">
          Create a new system super user account. This user will have full platform-level access.
        </p>
      </div>

      <CreatePlatformAdminForm />
    </div>
  )
}

