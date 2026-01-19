"use client"

import type React from "react"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { updateMember } from "@/app/actions/members"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"

interface EditMemberFormProps {
  member: any
}

export function EditMemberForm({ member }: EditMemberFormProps) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const [membershipStatus, setMembershipStatus] = useState(member.membership_status)
  const router = useRouter()

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setLoading(true)
    setError("")

    const formData = new FormData(e.currentTarget)
    const result = await updateMember(member.id, formData)

    if (result.error) {
      setError(result.error)
      setLoading(false)
    } else {
      router.push("/dashboard/members")
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {error && <div className="bg-destructive/10 text-destructive px-4 py-3 rounded-md text-sm">{error}</div>}

      <div className="space-y-2">
        <Label>Member Name</Label>
        <Input value={member.full_name} disabled />
        <p className="text-xs text-muted-foreground">Linked to user: {member.email}</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="phone">Phone Number</Label>
          <Input
            id="phone"
            name="phone"
            type="tel"
            defaultValue={member.phone || ""}
            placeholder="+1234567890"
            disabled={loading}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="date_of_birth">Date of Birth</Label>
          <Input
            id="date_of_birth"
            name="date_of_birth"
            type="date"
            defaultValue={member.date_of_birth ? new Date(member.date_of_birth).toISOString().split("T")[0] : ""}
            disabled={loading}
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="address">Address</Label>
        <Textarea
          id="address"
          name="address"
          defaultValue={member.address || ""}
          placeholder="123 Church Street, City, State, ZIP"
          disabled={loading}
          rows={3}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="membership_status">Membership Status *</Label>
        <Select name="membership_status" value={membershipStatus} onValueChange={setMembershipStatus} required>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="active">Active</SelectItem>
            <SelectItem value="inactive">Inactive</SelectItem>
            <SelectItem value="suspended">Suspended</SelectItem>
          </SelectContent>
        </Select>
        <input type="hidden" name="membership_status" value={membershipStatus} />
      </div>

      <div className="space-y-2">
        <Label htmlFor="notes">Notes</Label>
        <Textarea
          id="notes"
          name="notes"
          defaultValue={member.notes || ""}
          placeholder="Additional information about the member"
          disabled={loading}
          rows={4}
        />
      </div>

      <div className="flex gap-4">
        <Button type="button" variant="outline" onClick={() => router.back()} disabled={loading}>
          Cancel
        </Button>
        <Button type="submit" disabled={loading}>
          {loading ? "Saving..." : "Save Changes"}
        </Button>
      </div>
    </form>
  )
}
