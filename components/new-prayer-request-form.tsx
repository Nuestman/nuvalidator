"use client"

import type React from "react"
import { useState } from "react"
import { useRouter } from "next/navigation"
import { createPrayerRequest } from "@/app/actions/prayer-requests"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"

interface NewPrayerRequestFormProps {
  members: Array<{ id: number; full_name: string; email: string }>
  categories?: Array<{ id: number; name: string; description: string | null }>
}

export function NewPrayerRequestForm({ members, categories = [] }: NewPrayerRequestFormProps) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const [memberId, setMemberId] = useState("")
  const [category, setCategory] = useState("")
  const [priority, setPriority] = useState("normal")
  const [isPublic, setIsPublic] = useState(true)
  const router = useRouter()

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setLoading(true)
    setError("")

    const formData = new FormData(e.currentTarget)
    // Ensure category and is_public are explicitly set
    formData.set("category", category)
    formData.set("is_public", isPublic.toString())
    formData.set("priority", priority)
    
    const result = await createPrayerRequest(formData)

    if (result.error) {
      setError(result.error)
      setLoading(false)
    } else {
      router.push("/dashboard/prayer-requests")
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && (
        <div className="p-3 text-sm text-destructive bg-destructive/10 border border-destructive rounded-lg">
          {error}
        </div>
      )}

      <div className="space-y-2">
        <Label htmlFor="member_id">Requester *</Label>
        <Select name="member_id" required value={memberId} onValueChange={setMemberId}>
          <SelectTrigger>
            <SelectValue placeholder="Select member" />
          </SelectTrigger>
          <SelectContent>
            {members.map((member) => (
              <SelectItem key={member.id} value={member.id.toString()}>
                {member.full_name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <input type="hidden" name="member_id" value={memberId} />
      </div>

      <div className="space-y-2">
        <Label htmlFor="title">Title *</Label>
        <Input id="title" name="title" placeholder="Prayer request title..." required disabled={loading} />
      </div>

      <div className="space-y-2">
        <Label htmlFor="description">Description *</Label>
        <Textarea
          id="description"
          name="description"
          placeholder="Share your prayer request details..."
          required
          disabled={loading}
          rows={4}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="category">Category *</Label>
          <Select name="category" required value={category} onValueChange={setCategory}>
            <SelectTrigger>
              <SelectValue placeholder="Select category" />
            </SelectTrigger>
            <SelectContent>
              {categories.length > 0 ? (
                categories.map((cat) => (
                  <SelectItem key={cat.id} value={cat.name}>
                    {cat.name.charAt(0).toUpperCase() + cat.name.slice(1)}
                  </SelectItem>
                ))
              ) : (
                // Fallback to hardcoded values if categories not loaded
                <>
                  <SelectItem value="health">Health</SelectItem>
                  <SelectItem value="family">Family</SelectItem>
                  <SelectItem value="financial">Financial</SelectItem>
                  <SelectItem value="spiritual">Spiritual</SelectItem>
                  <SelectItem value="thanksgiving">Thanksgiving</SelectItem>
                  <SelectItem value="other">Other</SelectItem>
                </>
              )}
            </SelectContent>
          </Select>
          <input type="hidden" name="category" value={category} />
        </div>

        <div className="space-y-2">
          <Label htmlFor="priority">Priority</Label>
          <Select name="priority" value={priority} onValueChange={setPriority}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="low">Low</SelectItem>
              <SelectItem value="normal">Normal</SelectItem>
              <SelectItem value="high">High</SelectItem>
              <SelectItem value="urgent">Urgent</SelectItem>
            </SelectContent>
          </Select>
          <input type="hidden" name="priority" value={priority} />
        </div>
      </div>

      <div className="flex items-center space-x-2">
        <Switch id="is_public" name="is_public" checked={isPublic} onCheckedChange={setIsPublic} />
        <Label htmlFor="is_public">Make this prayer request public</Label>
        <input type="hidden" name="is_public" value={isPublic.toString()} />
      </div>

      <div className="flex gap-4">
        <Button type="submit" disabled={loading}>
          {loading ? "Submitting..." : "Submit Request"}
        </Button>
        <Button type="button" variant="outline" onClick={() => router.back()} disabled={loading}>
          Cancel
        </Button>
      </div>
    </form>
  )
}
