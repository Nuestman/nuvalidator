"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { MoreHorizontal, Pencil, Trash2 } from "lucide-react"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { useRouter } from "next/navigation"
import { deleteMinistry } from "@/app/actions/ministries"

export function MinistryActions({ ministryId }: { ministryId: number }) {
  const router = useRouter()
  const [isLoading, setIsLoading] = useState(false)

  const handleEdit = () => {
    router.push(`/dashboard/ministries/${ministryId}/edit`)
  }

  const handleDelete = async () => {
    if (!confirm("Are you sure you want to delete this ministry?")) return

    setIsLoading(true)
    try {
      await deleteMinistry(ministryId)
      router.refresh()
    } catch (error) {
      console.error("Failed to delete ministry:", error)
      alert("Failed to delete ministry")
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
        <DropdownMenuItem onClick={handleEdit}>
          <Pencil className="mr-2 h-4 w-4" />
          Edit
        </DropdownMenuItem>
        <DropdownMenuItem onClick={handleDelete} className="text-destructive">
          <Trash2 className="mr-2 h-4 w-4" />
          Delete
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
