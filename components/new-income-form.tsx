"use client"

import type React from "react"
import { useState } from "react"
import { useRouter } from "next/navigation"
import { createIncomeTransaction } from "@/app/actions/income"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"

interface NewIncomeFormProps {
  categories: Array<{ id: number; name: string; description: string | null }>
  members: Array<{ id: number; full_name: string; email: string }>
}

export function NewIncomeForm({ categories, members }: NewIncomeFormProps) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const [categoryId, setCategoryId] = useState("")
  const [paymentMethod, setPaymentMethod] = useState("")
  const [memberId, setMemberId] = useState("")
  const router = useRouter()

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setLoading(true)
    setError("")

    const formData = new FormData(e.currentTarget)
    const result = await createIncomeTransaction(formData)

    if (result.error) {
      setError(result.error)
      setLoading(false)
    } else {
      router.push("/dashboard/income")
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {error && (
        <div className="p-3 text-sm text-destructive bg-destructive/10 border border-destructive rounded-lg">
          {error}
        </div>
      )}

      <div className="grid gap-6 md:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="category_id">Category *</Label>
          <Select name="category_id" required value={categoryId} onValueChange={setCategoryId}>
            <SelectTrigger>
              <SelectValue placeholder="Select category" />
            </SelectTrigger>
            <SelectContent>
              {categories.map((category) => (
                <SelectItem key={category.id} value={category.id.toString()}>
                  {category.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <input type="hidden" name="category_id" value={categoryId} />
        </div>

        <div className="space-y-2">
          <Label htmlFor="amount">Amount *</Label>
          <Input
            id="amount"
            name="amount"
            type="number"
            step="0.01"
            min="0"
            placeholder="0.00"
            required
            disabled={loading}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="transaction_date">Transaction Date *</Label>
          <Input
            id="transaction_date"
            name="transaction_date"
            type="date"
            defaultValue={new Date().toISOString().split("T")[0]}
            required
            disabled={loading}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="payment_method">Payment Method *</Label>
          <Select name="payment_method" required value={paymentMethod} onValueChange={setPaymentMethod}>
            <SelectTrigger>
              <SelectValue placeholder="Select method" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="cash">Cash</SelectItem>
              <SelectItem value="check">Check</SelectItem>
              <SelectItem value="bank_transfer">Bank Transfer</SelectItem>
              <SelectItem value="mobile_money">Mobile Money</SelectItem>
              <SelectItem value="card">Card</SelectItem>
            </SelectContent>
          </Select>
          <input type="hidden" name="payment_method" value={paymentMethod} />
        </div>

        <div className="space-y-2">
          <Label htmlFor="member_id">Member (Optional)</Label>
          <Select name="member_id" value={memberId} onValueChange={setMemberId}>
            <SelectTrigger>
              <SelectValue placeholder="Select member" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">None</SelectItem>
              {members.map((member) => (
                <SelectItem key={member.id} value={member.id.toString()}>
                  {member.full_name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {memberId && memberId !== "none" && <input type="hidden" name="member_id" value={memberId} />}
        </div>

        <div className="space-y-2">
          <Label htmlFor="receipt_number">Receipt Number</Label>
          <Input id="receipt_number" name="receipt_number" placeholder="REC-001" disabled={loading} />
        </div>

        <div className="space-y-2">
          <Label htmlFor="reference_number">Reference Number</Label>
          <Input id="reference_number" name="reference_number" placeholder="REF-001" disabled={loading} />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="description">Description</Label>
        <Textarea id="description" name="description" placeholder="Transaction details..." disabled={loading} />
      </div>

      <div className="space-y-2">
        <Label htmlFor="notes">Notes</Label>
        <Textarea id="notes" name="notes" placeholder="Additional notes..." disabled={loading} />
      </div>

      <div className="flex gap-4">
        <Button type="submit" disabled={loading}>
          {loading ? "Creating..." : "Create Transaction"}
        </Button>
        <Button type="button" variant="outline" onClick={() => router.back()} disabled={loading}>
          Cancel
        </Button>
      </div>
    </form>
  )
}
