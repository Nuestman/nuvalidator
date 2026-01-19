"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { MoreHorizontal, Trash2, Eye, EyeOff } from "lucide-react"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { useRouter } from "next/navigation"
import { deleteAnnouncement, toggleAnnouncementStatus } from "@/app/actions/announcements"

export function AnnouncementActions({
  announcementId,
  isActive,
}: {
  announcementId: number
  isActive: boolean
}) {
  const router = useRouter()
  const [isLoading, setIsLoading] = useState(false)

  const handleToggleStatus = async () => {
    setIsLoading(true)
    try {
      await toggleAnnouncementStatus(announcementId)
      router.refresh()
    } catch (error) {
      console.error("Failed to toggle status:", error)
      alert("Failed to update announcement status")
    } finally {
      setIsLoading(false)
    }
  }

  const handleDelete = async () => {
    if (!confirm("Are you sure you want to delete this announcement?")) return

    setIsLoading(true)
    try {
      await deleteAnnouncement(announcementId)
      router.refresh()
    } catch (error) {
      console.error("Failed to delete announcement:", error)
      alert("Failed to delete announcement")
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="sm" disabled={isLoading}>
          <MoreHorizontal className="h-4 w-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onClick={handleToggleStatus}>
          {isActive ? (
            <>
              <EyeOff className="mr-2 h-4 w-4" />
              Deactivate
            </>
          ) : (
            <>
              <Eye className="mr-2 h-4 w-4" />
              Activate
            </>
          )}
        </DropdownMenuItem>
        <DropdownMenuItem onClick={handleDelete} className="text-destructive">
          <Trash2 className="mr-2 h-4 w-4" />
          Delete
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
