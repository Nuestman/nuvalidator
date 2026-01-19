import { getTenantById, getTenantUsers } from "@/app/actions/platform"
import { approveTenant, rejectTenant, activateTenant, deactivateTenant, deleteTenant, updateTenantMetadata } from "@/app/actions/platform"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { notFound, redirect } from "next/navigation"
import { format } from "date-fns"
import { TenantActions } from "@/components/platform/tenant-actions"
import { TenantMetadataForm } from "@/components/platform/tenant-metadata-form"
import { Users } from "@/components/platform/tenant-users"
import { Tenant2FAToggle } from "@/components/platform/tenant-2fa-toggle"

export const dynamic = 'force-dynamic'

export default async function TenantDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const tenantId = Number.parseInt(id)
  if (isNaN(tenantId)) {
    notFound()
  }

  const result = await getTenantById(tenantId)
  if ('error' in result) {
    notFound()
  }

  const tenant = result
  const users = await getTenantUsers(tenantId)

  const getStatusBadge = () => {
    if (tenant.deleted_at) {
      return <Badge variant="destructive">Deleted</Badge>
    }
    if (!tenant.is_active) {
      return <Badge variant="secondary">Inactive</Badge>
    }
    if (tenant.approval_status === 'pending') {
      return <Badge variant="outline" className="border-yellow-500 text-yellow-700">Pending Approval</Badge>
    }
    if (tenant.approval_status === 'rejected') {
      return <Badge variant="destructive">Rejected</Badge>
    }
    if (tenant.approval_status === 'approved') {
      return <Badge variant="default" className="bg-green-600">Active</Badge>
    }
    return <Badge variant="default">Active</Badge>
  }

  return (
    <div className="space-y-6">
      {/* Header Section */}
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 pb-4 border-b">
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">{tenant.name}</h1>
          <p className="text-sm text-muted-foreground">Tenant ID: {tenant.id}</p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          {getStatusBadge()}
          {tenant.plan_type && (
            <Badge variant="outline" className="font-medium">{tenant.plan_type}</Badge>
          )}
        </div>
      </div>

      {/* Main Content Grid */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Left Column - Tenant Information & User Statistics */}
        <div className="lg:col-span-2 space-y-6">
          {/* Tenant Information */}
          <Card>
            <CardHeader>
              <CardTitle>Tenant Information</CardTitle>
              <CardDescription>Basic tenant details and metadata</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1">
                  <Label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Name</Label>
                  <p className="text-sm font-medium">{tenant.name}</p>
                </div>
                <div className="space-y-1">
                  <Label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Organization Type</Label>
                  <p className="text-sm font-medium">{tenant.organization_type || "Not specified"}</p>
                </div>
                <div className="space-y-1">
                  <Label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Subdomain</Label>
                  <p className="text-sm font-medium">{tenant.subdomain || "Not set"}</p>
                </div>
                <div className="space-y-1">
                  <Label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Created At</Label>
                  <p className="text-sm font-medium">{format(new Date(tenant.created_at), "PPpp")}</p>
                </div>
                <div className="space-y-1">
                  <Label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Last Updated</Label>
                  <p className="text-sm font-medium">{format(new Date(tenant.updated_at), "PPpp")}</p>
                </div>
                {tenant.approved_at && (
                  <div className="space-y-1">
                    <Label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Approved At</Label>
                    <p className="text-sm font-medium">{format(new Date(tenant.approved_at), "PPpp")}</p>
                  </div>
                )}
                {tenant.rejection_reason && (
                  <div className="space-y-1 sm:col-span-2">
                    <Label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Rejection Reason</Label>
                    <p className="text-sm font-medium text-destructive">{tenant.rejection_reason}</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* User Statistics */}
          <Card>
            <CardHeader>
              <CardTitle>Users</CardTitle>
              <CardDescription>Tenant user metrics and management</CardDescription>
            </CardHeader>
            <CardContent>
              <Tabs defaultValue="stats" className="w-full">
                <TabsList className="grid w-full grid-cols-2">
                  <TabsTrigger value="stats" className="cursor-pointer">Statistics</TabsTrigger>
                  <TabsTrigger value="users" className="cursor-pointer">All Users</TabsTrigger>
                </TabsList>
                <TabsContent value="stats" className="space-y-6 mt-6">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-1">
                      <Label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Total Users</Label>
                      <p className="text-3xl font-bold">{tenant.user_count}</p>
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Active Users</Label>
                      <p className="text-3xl font-bold text-green-600">{tenant.active_user_count}</p>
                    </div>
                  </div>
                  
                  <div className="space-y-3 pt-4 border-t">
                    <Label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Admin Users</Label>
                    <div className="space-y-3">
                      {tenant.admin_users && tenant.admin_users.length > 0 ? (
                        tenant.admin_users.map((admin) => (
                          <div key={admin.id} className="p-3 border rounded-lg bg-muted/30 hover:bg-muted/50 transition-colors">
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex-1 min-w-0">
                                <p className="text-sm font-medium truncate">{admin.full_name}</p>
                                <p className="text-xs text-muted-foreground truncate mt-0.5">{admin.email}</p>
                              </div>
                              <div className="flex gap-1.5 flex-shrink-0">
                                {admin.is_active ? (
                                  <Badge variant="default" className="bg-green-600 text-xs">Active</Badge>
                                ) : (
                                  <Badge variant="secondary" className="text-xs">Inactive</Badge>
                                )}
                                {admin.email_verified ? (
                                  <Badge variant="outline" className="text-xs">Verified</Badge>
                                ) : (
                                  <Badge variant="outline" className="border-yellow-500 text-xs">Unverified</Badge>
                                )}
                              </div>
                            </div>
                          </div>
                        ))
                      ) : (
                        <p className="text-sm text-muted-foreground py-2">No admin users found</p>
                      )}
                    </div>
                  </div>
                </TabsContent>
                <TabsContent value="users" className="mt-6">
                  <Users users={users} />
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>
        </div>

        {/* Right Column - Actions */}
        <div className="space-y-6">
          <TenantActions tenant={tenant} />
        </div>
      </div>

      {/* SaaS Metadata & 2FA Settings */}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <TenantMetadataForm tenant={tenant} />
        </div>
        <div>
          <Tenant2FAToggle tenantId={tenant.id} require2FA={tenant.require_2fa === true} />
        </div>
      </div>
    </div>
  )
}

