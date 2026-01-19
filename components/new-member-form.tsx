"use client"

import type React from "react"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { createMember } from "@/app/actions/members"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"

interface NewMemberFormProps {
  availableUsers: any[]
}

export function NewMemberForm({ availableUsers }: NewMemberFormProps) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const [userId, setUserId] = useState("")
  const [membershipStatus, setMembershipStatus] = useState("active")
  const router = useRouter()

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setLoading(true)
    setError("")

    const formData = new FormData(e.currentTarget)
    const result = await createMember(formData)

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
        <Label htmlFor="user_id">Select User *</Label>
        <Select name="user_id" value={userId} onValueChange={setUserId} required>
          <SelectTrigger>
            <SelectValue placeholder="Choose a user" />
          </SelectTrigger>
          <SelectContent>
            {availableUsers.map((user) => (
              <SelectItem key={user.id} value={user.id.toString()}>
                {user.full_name} ({user.email})
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <input type="hidden" name="user_id" value={userId} />
        <p className="text-xs text-muted-foreground">Select a user to create a member profile for</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="phone">Phone Number</Label>
          <Input id="phone" name="phone" type="tel" placeholder="+1234567890" disabled={loading} />
        </div>

        <div className="space-y-2">
          <Label htmlFor="date_of_birth">Date of Birth</Label>
          <Input id="date_of_birth" name="date_of_birth" type="date" disabled={loading} />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="address">Address</Label>
        <Textarea
          id="address"
          name="address"
          placeholder="123 Church Street, City, State, ZIP"
          disabled={loading}
          rows={3}
        />
      </div>

      <div className="grid gap-4 md:grid-cols-2">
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
          <Label htmlFor="joined_date">Join Date</Label>
          <Input
            id="joined_date"
            name="joined_date"
            type="date"
            defaultValue={new Date().toISOString().split("T")[0]}
            disabled={loading}
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="notes">Notes</Label>
        <Textarea
          id="notes"
          name="notes"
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
          {loading ? "Creating..." : "Create Member"}
        </Button>
      </div>
    </form>
  )
}
