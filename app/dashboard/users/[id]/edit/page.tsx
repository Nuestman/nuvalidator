import { getCurrentUser } from "@/lib/auth"
import { redirect } from "next/navigation"
import { sql } from "@/lib/db"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { EditUserForm } from "@/components/edit-user-form"
import { notFound } from "next/navigation"

async function getUser(id: string, tenantId: number) {
  const result = await sql`
    SELECT id, email, full_name, role, is_active
    FROM users
    WHERE id = ${Number.parseInt(id)}
      AND tenant_id = ${tenantId}
  ` as Array<{
    id: number
    email: string
    full_name: string
    role: string
    is_active: boolean
  }>
  return result[0]
}

export default async function EditUserPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const currentUser = await getCurrentUser()

  if (!currentUser || currentUser.role !== "admin") {
    redirect("/dashboard")
  }

  if (!currentUser.tenant_id) {
    redirect("/login")
  }

  const user = await getUser(id, currentUser.tenant_id)

  if (!user) {
    notFound()
  }

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Edit User</h1>
        <p className="text-muted-foreground">Update user information for {user.full_name}</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>User Information</CardTitle>
          <CardDescription>Update the details for this user account</CardDescription>
        </CardHeader>
        <CardContent>
          <EditUserForm user={user} />
        </CardContent>
      </Card>
    </div>
  )
}
