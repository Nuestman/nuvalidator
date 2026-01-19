"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Check, X } from "lucide-react"
import { updatePrayerRequestStatus } from "@/app/actions/prayer-requests"
import { useRouter } from "next/navigation"

export function PrayerRequestActions({ requestId, status }: { requestId: number; status: string }) {
  const router = useRouter()
  const [isLoading, setIsLoading] = useState(false)

  const handleStatusChange = async (newStatus: string) => {
    setIsLoading(true)
    try {
      await updatePrayerRequestStatus(requestId, newStatus)
      router.refresh()
    } catch (error) {
      console.error("Failed to update status:", error)
      alert("Failed to update prayer request status")
    } finally {
      setIsLoading(false)
    }
  }

  if (status === "answered") {
    return (
      <div className="flex items-center gap-2">
        <Check className="h-4 w-4 text-green-600" />
        <span className="text-sm text-green-600 font-medium">Answered</span>
      </div>
    )
  }

  if (status === "closed") {
    return (
      <div className="flex items-center gap-2">
        <X className="h-4 w-4 text-muted-foreground" />
        <span className="text-sm text-muted-foreground font-medium">Closed</span>
      </div>
    )
  }

  return (
    <div className="flex items-center gap-2">
      <Button size="sm" variant="outline" onClick={() => handleStatusChange("answered")} disabled={isLoading}>
        <Check className="h-3 w-3 mr-1" />
        Mark Answered
      </Button>
      <Button
        size="sm"
        variant="ghost"
        onClick={() => handleStatusChange("closed")}
        disabled={isLoading}
        className="text-muted-foreground"
      >
        <X className="h-3 w-3 mr-1" />
        Close
      </Button>
    </div>
  )
}
