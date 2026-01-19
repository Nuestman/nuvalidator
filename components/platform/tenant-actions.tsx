"use client"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { approveTenant, rejectTenant, activateTenant, deactivateTenant, deleteTenant } from "@/app/actions/platform"
import { useRouter } from "next/navigation"
import { CheckCircle2, XCircle, Power, PowerOff, Trash2, AlertTriangle } from "lucide-react"
import toast from "react-hot-toast"

interface Tenant {
  id: number
  name: string
  is_active: boolean
  approval_status: string | null
  deleted_at: Date | null
}

interface TenantActionsProps {
  tenant: Tenant
}

export function TenantActions({ tenant }: TenantActionsProps) {
  const router = useRouter()
  const [loading, setLoading] = useState<string | null>(null)
  const [rejectionReason, setRejectionReason] = useState("")
  const [showRejectDialog, setShowRejectDialog] = useState(false)
  const [showDeleteDialog, setShowDeleteDialog] = useState(false)

  const handleAction = async (action: string, actionFn: () => Promise<any>) => {
    setLoading(action)
    try {
      const result = await actionFn()
      if (result?.error) {
        toast.error(result.error)
      } else {
        toast.success("Action completed successfully")
        router.refresh()
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "An error occurred")
    } finally {
      setLoading(null)
    }
  }

  const handleApprove = () => {
    handleAction("approve", () => approveTenant(tenant.id))
  }

  const handleReject = () => {
    handleAction("reject", () => rejectTenant(tenant.id, rejectionReason || undefined))
    setShowRejectDialog(false)
    setRejectionReason("")
  }

  const handleActivate = () => {
    handleAction("activate", () => activateTenant(tenant.id))
  }

  const handleDeactivate = () => {
    handleAction("deactivate", () => deactivateTenant(tenant.id))
  }

  const handleDelete = () => {
    handleAction("delete", () => deleteTenant(tenant.id))
    setShowDeleteDialog(false)
  }

  const isPending = tenant.approval_status === 'pending'
  const isRejected = tenant.approval_status === 'rejected'
  const isApproved = tenant.approval_status === 'approved'
  const isDeleted = tenant.deleted_at !== null

  return (
    <Card>
      <CardHeader>
        <CardTitle>Tenant Actions</CardTitle>
        <CardDescription>Manage tenant lifecycle and approval</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="max-w-2xl space-y-4">
          {/* Approval Actions */}
          {isPending && (
            <div className="flex flex-col sm:flex-row gap-3">
              <Button
                onClick={handleApprove}
                disabled={loading !== null}
                className="flex-1 cursor-pointer min-w-[140px]"
              >
                <CheckCircle2 className="h-4 w-4 mr-2" />
                {loading === "approve" ? "Approving..." : "Approve Tenant"}
              </Button>
              <Dialog open={showRejectDialog} onOpenChange={setShowRejectDialog}>
                <DialogTrigger asChild>
                  <Button variant="destructive" disabled={loading !== null} className="cursor-pointer min-w-[140px]">
                    <XCircle className="h-4 w-4 mr-2" />
                    Reject
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-md">
                  <DialogHeader>
                    <DialogTitle>Reject Tenant</DialogTitle>
                    <DialogDescription>
                      Reject this tenant registration. You can provide an optional reason.
                    </DialogDescription>
                  </DialogHeader>
                  <div className="space-y-4 py-4">
                    <div className="space-y-2">
                      <Label htmlFor="rejection-reason">Rejection Reason (Optional)</Label>
                      <Textarea
                        id="rejection-reason"
                        value={rejectionReason}
                        onChange={(e) => setRejectionReason(e.target.value)}
                        placeholder="Enter reason for rejection..."
                        rows={4}
                        className="resize-none"
                      />
                    </div>
                  </div>
                  <DialogFooter>
                    <Button variant="outline" onClick={() => setShowRejectDialog(false)} className="cursor-pointer">
                      Cancel
                    </Button>
                    <Button variant="destructive" onClick={handleReject} disabled={loading === "reject"} className="cursor-pointer">
                      {loading === "reject" ? "Rejecting..." : "Reject Tenant"}
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            </div>
          )}

          {/* Status Change Actions */}
          {isApproved && !isDeleted && (
            <div className="flex flex-col sm:flex-row gap-3">
              {tenant.is_active ? (
                <Button
                  onClick={handleDeactivate}
                  disabled={loading !== null}
                  variant="outline"
                  className="cursor-pointer min-w-[160px]"
                >
                  <PowerOff className="h-4 w-4 mr-2" />
                  {loading === "deactivate" ? "Deactivating..." : "Deactivate Tenant"}
                </Button>
              ) : (
                <Button
                  onClick={handleActivate}
                  disabled={loading !== null}
                  className="cursor-pointer min-w-[160px]"
                >
                  <Power className="h-4 w-4 mr-2" />
                  {loading === "activate" ? "Activating..." : "Activate Tenant"}
                </Button>
              )}
            </div>
          )}

          {/* Re-activate Rejected Tenant */}
          {isRejected && !isDeleted && (
            <Button
              onClick={handleApprove}
              disabled={loading !== null}
              className="cursor-pointer min-w-[180px]"
            >
              <CheckCircle2 className="h-4 w-4 mr-2" />
              {loading === "approve" ? "Approving..." : "Approve (Re-activate)"}
            </Button>
          )}

          {/* Delete Action */}
          {!isDeleted && (
            <div className="pt-4 border-t">
              <Dialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
                <DialogTrigger asChild>
                  <Button variant="destructive" disabled={loading !== null} className="cursor-pointer min-w-[140px]">
                    <Trash2 className="h-4 w-4 mr-2" />
                    Delete Tenant
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-md">
                  <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                      <AlertTriangle className="h-5 w-5 text-destructive" />
                      Delete Tenant
                    </DialogTitle>
                    <DialogDescription>
                      This will soft-delete the tenant and deactivate all users. This action can be reversed by a system administrator.
                    </DialogDescription>
                  </DialogHeader>
                  <DialogFooter>
                    <Button variant="outline" onClick={() => setShowDeleteDialog(false)} className="cursor-pointer">
                      Cancel
                    </Button>
                    <Button variant="destructive" onClick={handleDelete} disabled={loading === "delete"} className="cursor-pointer">
                      {loading === "delete" ? "Deleting..." : "Delete Tenant"}
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            </div>
          )}

          {isDeleted && (
            <div className="p-4 bg-muted rounded-lg text-center text-muted-foreground">
              This tenant has been deleted
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  )
}

