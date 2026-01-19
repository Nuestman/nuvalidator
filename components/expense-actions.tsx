"use client"

import { Button } from "@/components/ui/button"
import { Check, X } from "lucide-react"
import { approveExpenseTransaction, rejectExpenseTransaction } from "@/app/actions/expense"
import { useState } from "react"
import { useRouter } from "next/navigation"

interface ExpenseActionsProps {
  transactionId: number
}

export function ExpenseActions({ transactionId }: ExpenseActionsProps) {
  const [loading, setLoading] = useState(false)
  const router = useRouter()

  async function handleApprove() {
    setLoading(true)
    const result = await approveExpenseTransaction(transactionId)
    if (result.error) {
      alert(result.error)
    }
    setLoading(false)
    router.refresh()
  }

  async function handleReject() {
    setLoading(true)
    const result = await rejectExpenseTransaction(transactionId)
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
