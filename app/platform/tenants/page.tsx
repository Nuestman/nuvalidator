import { getAllTenants } from "@/app/actions/platform"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import Link from "next/link"
import { Building2, CheckCircle2, XCircle, Clock, AlertCircle } from "lucide-react"
import { format } from "date-fns"
import { ViewToggle } from "@/components/view-toggle"
import { Filters } from "@/components/platform/filters"

export const dynamic = 'force-dynamic'

export default async function TenantsPage({
  searchParams,
}: {
  searchParams: Promise<{ view?: string; search?: string; approval_status?: string; is_active?: string; plan_type?: string }>
}) {
  const params = await searchParams
  const view = params.view || "card"
  const tenants = await getAllTenants({
    search: params.search,
    approval_status: params.approval_status,
    is_active: params.is_active,
    plan_type: params.plan_type,
  })

  const getStatusBadge = (tenant: typeof tenants[0]) => {
    if (tenant.deleted_at) {
      return <Badge variant="destructive">Deleted</Badge>
    }
    if (!tenant.is_active) {
      return <Badge variant="secondary">Inactive</Badge>
    }
    if (tenant.approval_status === 'pending') {
      return <Badge variant="outline" className="border-yellow-500 text-yellow-700">
        <Clock className="h-3 w-3 mr-1" />
        Pending
      </Badge>
    }
    if (tenant.approval_status === 'rejected') {
      return <Badge variant="destructive">
        <XCircle className="h-3 w-3 mr-1" />
        Rejected
      </Badge>
    }
    if (tenant.approval_status === 'approved') {
      return <Badge variant="default" className="bg-green-600">
        <CheckCircle2 className="h-3 w-3 mr-1" />
        Active
      </Badge>
    }
    return <Badge variant="default">Active</Badge>
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold">Tenant Management</h1>
          <p className="text-muted-foreground mt-2">
            Manage all registered tenants and their lifecycle
          </p>
        </div>
        <ViewToggle currentView={view} />
      </div>

      <Filters
        fields={[
          {
            key: "search",
            label: "Search",
            type: "text",
            placeholder: "Search by name or organization type",
          },
          {
            key: "approval_status",
            label: "Approval Status",
            type: "select",
            options: [
              { value: "pending", label: "Pending" },
              { value: "approved", label: "Approved" },
              { value: "rejected", label: "Rejected" },
            ],
          },
          {
            key: "is_active",
            label: "Active Status",
            type: "select",
            options: [
              { value: "true", label: "Active" },
              { value: "false", label: "Inactive" },
            ],
          },
          {
            key: "plan_type",
            label: "Plan Type",
            type: "select",
            options: [
              { value: "free", label: "Free" },
              { value: "trial", label: "Trial" },
              { value: "paid", label: "Paid" },
            ],
          },
        ]}
      />

      <Card>
        <CardHeader>
          <CardTitle>All Tenants</CardTitle>
          <CardDescription>
            {tenants.length} tenant{tenants.length !== 1 ? 's' : ''} registered
          </CardDescription>
        </CardHeader>
        <CardContent>
          {tenants.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <Building2 className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>No tenants registered yet</p>
            </div>
          ) : view === "card" ? (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {tenants.map((tenant) => (
                <Card key={tenant.id} className="hover:bg-accent/50 transition-colors cursor-pointer">
                  <Link href={`/platform/tenants/${tenant.id}`}>
                    <CardHeader>
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <CardTitle className="text-lg">{tenant.name}</CardTitle>
                          <div className="flex items-center gap-2 mt-2 flex-wrap">
                            {getStatusBadge(tenant)}
                            {tenant.plan_type && (
                              <Badge variant="outline">{tenant.plan_type}</Badge>
                            )}
                          </div>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-2 text-sm">
                      <div>
                        <span className="text-muted-foreground">Organization Type:</span>{" "}
                        <span className="font-medium">{tenant.organization_type || "Not specified"}</span>
                      </div>
                      <div>
                        <span className="text-muted-foreground">Users:</span>{" "}
                        <span className="font-medium">{tenant.active_user_count} / {tenant.user_count}</span>
                      </div>
                      <div>
                        <span className="text-muted-foreground">Created:</span>{" "}
                        <span className="font-medium">{format(new Date(tenant.created_at), "MMM d, yyyy")}</span>
                      </div>
                      {tenant.rejection_reason && (
                        <div className="mt-2 p-2 bg-destructive/10 border border-destructive/20 rounded text-sm">
                          <div className="flex items-center gap-2 text-destructive">
                            <AlertCircle className="h-4 w-4" />
                            <span className="font-medium">Rejected</span>
                          </div>
                        </div>
                      )}
                    </CardContent>
                  </Link>
                </Card>
              ))}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b">
                    <th className="text-left p-4 font-medium">Name</th>
                    <th className="text-left p-4 font-medium">Status</th>
                    <th className="text-left p-4 font-medium">Organization Type</th>
                    <th className="text-left p-4 font-medium">Users</th>
                    <th className="text-left p-4 font-medium">Created</th>
                    <th className="text-right p-4 font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {tenants.map((tenant) => (
                    <tr key={tenant.id} className="border-b hover:bg-muted/50 cursor-pointer">
                      <td className="p-4 font-medium">
                        <Link href={`/platform/tenants/${tenant.id}`} className="hover:underline cursor-pointer">
                          {tenant.name}
                        </Link>
                      </td>
                      <td className="p-4">
                        <div className="flex items-center gap-2 flex-wrap">
                          {getStatusBadge(tenant)}
                          {tenant.plan_type && (
                            <Badge variant="outline" className="text-xs">{tenant.plan_type}</Badge>
                          )}
                        </div>
                      </td>
                      <td className="p-4">{tenant.organization_type || "Not specified"}</td>
                      <td className="p-4">
                        {tenant.active_user_count} / {tenant.user_count}
                      </td>
                      <td className="p-4">{format(new Date(tenant.created_at), "MMM d, yyyy")}</td>
                      <td className="p-4">
                        <Link href={`/platform/tenants/${tenant.id}`}>
                          <Button variant="outline" size="sm" className="cursor-pointer">
                            View
                          </Button>
                        </Link>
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

