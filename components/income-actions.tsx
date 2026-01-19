"use client"

import { Button } from "@/components/ui/button"
import { Check, X } from "lucide-react"
import { approveIncomeTransaction, rejectIncomeTransaction } from "@/app/actions/income"
import { useState } from "react"
import { useRouter } from "next/navigation"

interface IncomeActionsProps {
  transactionId: number
}

export function IncomeActions({ transactionId }: IncomeActionsProps) {
  const [loading, setLoading] = useState(false)
  const router = useRouter()

  async function handleApprove() {
    setLoading(true)
    const result = await approveIncomeTransaction(transactionId)
    if (result.error) {
      alert(result.error)
    }
    setLoading(false)
    router.refresh()
  }

  async function handleReject() {
    setLoading(true)
    const result = await rejectIncomeTransaction(transactionId)
    if (result.error) {
      alert(result.error)
    }
    setLoading(false)
    router.refresh()
  }

  return (
    <div className="flex gap-2">
      <Button size="sm" variant="default" onClick={handleApprove} disabled={loading}>
        <Check className="h-4 w-4" />
      </Button>
      <Button size="sm" variant="destructive" onClick={handleReject} disabled={loading}>
        <X className="h-4 w-4" />
      </Button>
    </div>
  )
}
