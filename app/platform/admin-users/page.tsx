import { getPlatformAdmins } from "@/app/actions/platform"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import Link from "next/link"
import { UserPlus, Shield, CheckCircle2, XCircle } from "lucide-react"
import { format } from "date-fns"
import { ViewToggle } from "@/components/view-toggle"

export const dynamic = 'force-dynamic'

export default async function PlatformAdminsPage({
  searchParams,
}: {
  searchParams: Promise<{ view?: string }>
}) {
  const params = await searchParams
  const view = params.view || "card"
  const admins = await getPlatformAdmins()

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold">Platform Administrators</h1>
          <p className="text-muted-foreground mt-2">
            Manage system super users with full platform access
          </p>
        </div>
        <div className="flex gap-2">
          <ViewToggle currentView={view} />
          <Link href="/platform/admin-users/new">
            <Button className="cursor-pointer">
              <UserPlus className="h-4 w-4 mr-2" />
              Create Platform Admin
            </Button>
          </Link>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>System Super Users</CardTitle>
          <CardDescription>
            {admins.length} platform administrator{admins.length !== 1 ? 's' : ''}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {admins.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <Shield className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>No platform administrators found</p>
              <Link href="/platform/admin-users/new">
                <Button variant="outline" className="mt-4 cursor-pointer">
                  Create First Platform Admin
                </Button>
              </Link>
            </div>
          ) : view === "card" ? (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {admins.map((admin) => (
                <Card key={admin.id} className="hover:bg-accent/50 transition-colors">
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <CardTitle className="text-lg">{admin.full_name}</CardTitle>
                        <div className="flex items-center gap-2 mt-2 flex-wrap">
                          <Badge variant="default" className="bg-purple-600">
                            <Shield className="h-3 w-3 mr-1" />
                            System Super User
                          </Badge>
                          {admin.is_active ? (
                            <Badge variant="default" className="bg-green-600">
                              <CheckCircle2 className="h-3 w-3 mr-1" />
                              Active
                            </Badge>
                          ) : (
                            <Badge variant="secondary">
                              <XCircle className="h-3 w-3 mr-1" />
                              Inactive
                            </Badge>
                          )}
                          {admin.email_verified ? (
                            <Badge variant="outline">Verified</Badge>
                          ) : (
                            <Badge variant="outline" className="border-yellow-500">
                              Unverified
                            </Badge>
                          )}
                        </div>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-2 text-sm">
                    <div>
                      <span className="text-muted-foreground">Email:</span>{" "}
                      <span className="font-medium">{admin.email}</span>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Created:</span>{" "}
                      <span className="font-medium">{format(new Date(admin.created_at), "MMM d, yyyy")}</span>
                    </div>
                    {admin.last_login && (
                      <div>
                        <span className="text-muted-foreground">Last Login:</span>{" "}
                        <span className="font-medium">{format(new Date(admin.last_login), "MMM d, yyyy")}</span>
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b">
                    <th className="text-left p-4 font-medium">Name</th>
                    <th className="text-left p-4 font-medium">Email</th>
                    <th className="text-left p-4 font-medium">Status</th>
                    <th className="text-left p-4 font-medium">Created</th>
                    <th className="text-left p-4 font-medium">Last Login</th>
                  </tr>
                </thead>
                <tbody>
                  {admins.map((admin) => (
                    <tr key={admin.id} className="border-b hover:bg-muted/50">
                      <td className="p-4 font-medium">{admin.full_name}</td>
                      <td className="p-4">{admin.email}</td>
                      <td className="p-4">
                        <div className="flex items-center gap-2 flex-wrap">
                          {admin.is_active ? (
                            <Badge variant="default" className="bg-green-600">
                              <CheckCircle2 className="h-3 w-3 mr-1" />
                              Active
                            </Badge>
                          ) : (
                            <Badge variant="secondary">
                              <XCircle className="h-3 w-3 mr-1" />
                              Inactive
                            </Badge>
                          )}
                          {admin.email_verified ? (
                            <Badge variant="outline">Verified</Badge>
                          ) : (
                            <Badge variant="outline" className="border-yellow-500">
                              Unverified
                            </Badge>
                          )}
                        </div>
                      </td>
                      <td className="p-4">{format(new Date(admin.created_at), "MMM d, yyyy")}</td>
                      <td className="p-4">
                        {admin.last_login ? format(new Date(admin.last_login), "MMM d, yyyy") : "Never"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

