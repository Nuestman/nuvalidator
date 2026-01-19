import { getCurrentUser } from "@/lib/auth"
import { redirect } from "next/navigation"
import { sql } from "@/lib/db"
import { ProfileForm } from "@/components/profile-form"

async function getMemberInfo(userId: number) {
  try {
    // Try to query with avatar_url column
    const result = await sql`
      SELECT 
        id, 
        phone, 
        COALESCE(avatar_url, NULL) as avatar_url,
        address, 
        date_of_birth, 
        membership_status, 
        joined_date
      FROM members
      WHERE user_id = ${userId}
      LIMIT 1
    ` as Array<{
      id: number
      phone: string | null
      avatar_url: string | null
      address: string | null
      date_of_birth: Date | string | null
      membership_status: string
      joined_date: Date | string | null
    }>

    return result[0] || null
  } catch (error: any) {
    // If avatar_url column doesn't exist, query without it
    if (error?.code === "42703" || error?.message?.includes("avatar_url")) {
      const result = await sql`
        SELECT id, phone, address, date_of_birth, membership_status, joined_date
        FROM members
        WHERE user_id = ${userId}
        LIMIT 1
      ` as Array<{
        id: number
        phone: string | null
        address: string | null
        date_of_birth: Date | string | null
        membership_status: string
        joined_date: Date | string | null
      }>

      return result[0] ? { ...result[0], avatar_url: null } : null
    }
    throw error
  }
}

export default async function ProfilePage() {
  const user = await getCurrentUser()

  if (!user) {
    redirect("/login")
  }

  const memberInfo = await getMemberInfo(user.id)

  return (
    <div className="max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl md:text-3xl font-bold tracking-tight">Profile Management</h1>
        <p className="text-muted-foreground">Update your personal information and profile details</p>
      </div>

      <ProfileForm user={user} memberInfo={memberInfo} />
    </div>
  )
}

