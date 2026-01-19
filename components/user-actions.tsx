"use client"

import type React from "react"
import { useRouter } from "next/navigation"
import { useState } from "react"
import { deleteUser, resetUserPassword, approveUser, deactivateUser, blockUser } from "@/app/actions/users"
import { Button } from "@/components/ui/button"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { MoreHorizontal, Trash2, Key, Pencil, CheckCircle2, XCircle, Ban } from "lucide-react"
import { toast } from "react-hot-toast"

interface UserActionsProps {
  user: any
  currentUserId: number
}

export function UserActions({ user, currentUserId }: UserActionsProps) {
  const [showResetDialog, setShowResetDialog] = useState(false)
  const [showDeleteDialog, setShowDeleteDialog] = useState(false)
  const [loading, setLoading] = useState(false)
  const [approving, setApproving] = useState(false)
  const [deactivating, setDeactivating] = useState(false)
  const [error, setError] = useState("")
  const router = useRouter()
  
  const isCurrentUser = user.id === currentUserId
  const canApprove = !user.is_active && user.email_verified
  const canDeactivate = user.is_active && !isCurrentUser

  async function handleResetPassword(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setLoading(true)
    setError("")

    const formData = new FormData(e.currentTarget)
    const result = await resetUserPassword(user.id, formData)

    if (result.error) {
      setError(result.error)
      setLoading(false)
    } else {
      setShowResetDialog(false)
      setLoading(false)
    }
  }

  async function handleDelete() {
    setLoading(true)
    setError("")

    const result = await deleteUser(user.id)

    if (result.error) {
      setError(result.error)
      setLoading(false)
    } else {
      setShowDeleteDialog(false)
      setLoading(false)
      toast.success("User deleted successfully")
      router.refresh()
    }
  }

  async function handleApprove() {
    setApproving(true)
    setError("")

    const result = await approveUser(user.id)

    if (result.error) {
      setError(result.error)
      toast.error(result.error)
      setApproving(false)
    } else {
      toast.success("User approved successfully")
      setApproving(false)
      router.refresh()
    }
  }

  async function handleDeactivate() {
    setDeactivating(true)
    setError("")

    const result = await deactivateUser(user.id)

    if (result.error) {
      setError(result.error)
      toast.error(result.error)
      setDeactivating(false)
    } else {
      toast.success("User deactivated successfully")
      setDeactivating(false)
      router.refresh()
    }
  }

  async function handleBlock() {
    setDeactivating(true)
    setError("")

    const result = await blockUser(user.id)

    if (result.error) {
      setError(result.error)
      toast.error(result.error)
      setDeactivating(false)
    } else {
      toast.success("User blocked successfully")
      setDeactivating(false)
      router.refresh()
    }
  }

  return (
    <>
      <div className="flex justify-end">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="sm">
              <MoreHorizontal className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={() => router.push(`/dashboard/users/${user.id}/edit`)}>
              <Pencil className="mr-2 h-4 w-4" />
              Edit User
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => setShowResetDialog(true)}>
              <Key className="mr-2 h-4 w-4" />
              Reset Password
            </DropdownMenuItem>
            {canApprove && (
              <DropdownMenuItem onClick={handleApprove} disabled={approving}>
                <CheckCircle2 className="mr-2 h-4 w-4" />
                {approving ? "Approving..." : "Approve User"}
              </DropdownMenuItem>
            )}
            {canDeactivate && (
              <>
                <DropdownMenuItem onClick={handleDeactivate} disabled={deactivating}>
                  <XCircle className="mr-2 h-4 w-4" />
                  {deactivating ? "Deactivating..." : "Deactivate User"}
                </DropdownMenuItem>
                <DropdownMenuItem onClick={handleBlock} disabled={deactivating} className="text-red-600">
                  <Ban className="mr-2 h-4 w-4" />
                  {deactivating ? "Blocking..." : "Block User"}
                </DropdownMenuItem>
              </>
            )}
            {!isCurrentUser && (
              <DropdownMenuItem onClick={() => setShowDeleteDialog(true)} className="text-destructive">
                <Trash2 className="mr-2 h-4 w-4" />
                Delete User
              </DropdownMenuItem>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <Dialog open={showResetDialog} onOpenChange={setShowResetDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reset Password</DialogTitle>
            <DialogDescription>Set a new password for {user.full_name}</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleResetPassword} className="space-y-4">
            {error && <div className="text-sm text-destructive">{error}</div>}
            <div className="space-y-2">
              <Label htmlFor="new_password">New Password</Label>
              <Input
                id="new_password"
                name="new_password"
                type="password"
                placeholder="Min. 6 characters"
                minLength={6}
                required
                disabled={loading}
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setShowResetDialog(false)} disabled={loading}>
                Cancel
              </Button>
              <Button type="submit" disabled={loading}>
                {loading ? "Resetting..." : "Reset Password"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Deactivate User</DialogTitle>
            <DialogDescription>
              Are you sure you want to deactivate {user.full_name}? They will no longer be able to access the system.
            </DialogDescription>
          </DialogHeader>
          {error && <div className="text-sm text-destructive">{error}</div>}
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowDeleteDialog(false)} disabled={loading}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleDelete} disabled={loading}>
              {loading ? "Deactivating..." : "Deactivate"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
