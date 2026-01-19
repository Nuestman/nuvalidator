import { getCurrentUser } from "@/lib/auth"
import { redirect } from "next/navigation"
import { ProfileForm } from "@/components/profile-form"

export default async function PlatformProfilePage() {
  const user = await getCurrentUser()

  if (!user) {
    redirect("/login")
  }

  if (!user.is_system_super_user) {
    redirect("/dashboard")
  }

  // Platform admins don't have member records, so pass null
  const memberInfo = null

  return (
    <div className="max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl md:text-3xl font-bold tracking-tight">Profile Management</h1>
        <p className="text-muted-foreground">Update your platform administrator profile information</p>
      </div>

      <ProfileForm user={user} memberInfo={memberInfo} />
    </div>
  )
}

