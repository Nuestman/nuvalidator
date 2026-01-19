import { sql } from "@/lib/db"
import { getCurrentUser } from "@/lib/auth"
import { redirect } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import Link from "next/link"
import { UserPlus } from "lucide-react"
import { UserActions } from "@/components/user-actions"
import { ViewToggle } from "@/components/view-toggle"

export default async function UsersPage({
  searchParams,
}: {
  searchParams: Promise<{ view?: string }>
}) {
  const params = await searchParams
  const currentUser = await getCurrentUser()
  if (!currentUser || currentUser.role !== "admin") {
    redirect("/dashboard")
  }

  if (!currentUser.tenant_id) {
    redirect("/login")
  }

  const users = (await sql`
    SELECT 
      u.id,
      u.email,
      u.full_name,
      u.is_active,
      u.email_verified,
      u.created_at,
      COALESCE(
        (SELECT string_agg(r.name, ', ' ORDER BY r.name)
         FROM user_roles ur
         JOIN roles r ON ur.role_id = r.id
         WHERE ur.user_id = u.id AND ur.tenant_id = ${currentUser.tenant_id}),
        'member'
      ) as role
    FROM users u
    WHERE u.tenant_id = ${currentUser.tenant_id}
    ORDER BY u.created_at DESC
  `) as Array<{
    id: number
    email: string
    full_name: string
    role: string
    is_active: boolean
    email_verified: boolean | null
    created_at: Date | string
  }>

  const roleColors = {
    admin: "bg-red-100 text-red-800",
    finance_manager: "bg-blue-100 text-blue-800",
    treasurer: "bg-green-100 text-green-800",
    member: "bg-gray-100 text-gray-800",
  }

  const view = params.view || "table"

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-2xl sm:text-3xl font-bold">User Management</h1>
          <p className="text-sm sm:text-base text-muted-foreground">Manage system users and their roles</p>
        </div>
        <div className="flex gap-2 flex-shrink-0">
          <ViewToggle currentView={view} />
          <Link href="/dashboard/users/new">
            <Button className="whitespace-nowrap">
              <UserPlus className="mr-2 h-4 w-4" />
              Add User
            </Button>
          </Link>
        </div>
      </div>

      {view === "card" ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {users.map((user: any) => (
            <Card key={user.id} className="hover:shadow-lg transition-shadow">
              <CardHeader>
                <div className="flex justify-between items-start">
                  <div>
                    <CardTitle className="text-lg">{user.full_name}</CardTitle>
                    <p className="text-sm text-muted-foreground">{user.email}</p>
                  </div>
                  <div className="flex flex-col gap-1 items-end">
                    <Badge variant={user.is_active ? "default" : "secondary"}>
                      {user.is_active ? "Active" : "Pending Approval"}
                    </Badge>
                    {!user.email_verified && (
                      <Badge variant="outline" className="bg-yellow-50 text-yellow-700 border-yellow-300 text-xs">
                        Email Not Verified
                      </Badge>
                    )}
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <Badge className={roleColors[user.role as keyof typeof roleColors]}>
                  {user.role.replace("_", " ").toUpperCase()}
                </Badge>
                <p className="text-xs text-muted-foreground">
                  Created: {new Date(user.created_at).toLocaleDateString()}
                </p>
                <UserActions user={user} currentUserId={currentUser.id} />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>All Users ({users.length})</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b">
                    <th className="text-left p-4 font-medium">Name</th>
                    <th className="text-left p-4 font-medium">Email</th>
                    <th className="text-left p-4 font-medium">Role</th>
                    <th className="text-left p-4 font-medium">Status</th>
                    <th className="text-left p-4 font-medium">Created</th>
                    <th className="text-right p-4 font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((user: any) => (
                    <tr key={user.id} className="border-b hover:bg-muted/50">
                      <td className="p-4 font-medium">{user.full_name}</td>
                      <td className="p-4">{user.email}</td>
                      <td className="p-4">
                        <Badge className={roleColors[user.role as keyof typeof roleColors]}>
                          {user.role.replace("_", " ").toUpperCase()}
                        </Badge>
                      </td>
                      <td className="p-4">
                        <div className="flex flex-col gap-1">
                          {user.is_active ? (
                            <Badge className="bg-green-100 text-green-800 w-fit">Active</Badge>
                          ) : (
                            <Badge className="bg-gray-100 text-gray-800 w-fit">Pending Approval</Badge>
                          )}
                          {!user.email_verified && (
                            <Badge variant="outline" className="bg-yellow-50 text-yellow-700 border-yellow-300 w-fit text-xs">
                              Email Not Verified
                            </Badge>
                          )}
                        </div>
                      </td>
                      <td className="p-4">{new Date(user.created_at).toLocaleDateString()}</td>
                      <td className="p-4">
                        <UserActions user={user} currentUserId={currentUser.id} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
