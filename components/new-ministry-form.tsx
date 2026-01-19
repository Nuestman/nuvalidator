"use client"

import type React from "react"
import { useState } from "react"
import { useRouter } from "next/navigation"
import { createMinistry } from "@/app/actions/ministries"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"

interface NewMinistryFormProps {
  leaders: Array<{ id: number; full_name: string; email: string }>
}

export function NewMinistryForm({ leaders }: NewMinistryFormProps) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const [leaderId, setLeaderId] = useState("")
  const router = useRouter()

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setLoading(true)
    setError("")

    const formData = new FormData(e.currentTarget)
    const result = await createMinistry(formData)

    if (result.error) {
      setError(result.error)
      setLoading(false)
    } else {
      router.push("/dashboard/ministries")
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
        <Label htmlFor="name">Ministry Name *</Label>
        <Input id="name" name="name" placeholder="e.g., Youth Ministry" required disabled={loading} />
      </div>

      <div className="space-y-2">
        <Label htmlFor="description">Description</Label>
        <Textarea
          id="description"
          name="description"
          placeholder="Brief description of the ministry..."
          disabled={loading}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="leader_id">Ministry Leader (Optional)</Label>
        <Select name="leader_id" value={leaderId} onValueChange={setLeaderId}>
          <SelectTrigger>
            <SelectValue placeholder="Select leader" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="none">None</SelectItem>
            {leaders.map((leader) => (
              <SelectItem key={leader.id} value={leader.id.toString()}>
                {leader.full_name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {leaderId && leaderId !== "none" && <input type="hidden" name="leader_id" value={leaderId} />}
      </div>

      <div className="flex gap-4">
        <Button type="submit" disabled={loading}>
          {loading ? "Creating..." : "Create Ministry"}
        </Button>
        <Button type="button" variant="outline" onClick={() => router.back()} disabled={loading}>
          Cancel
        </Button>
      </div>
    </form>
  )
}
