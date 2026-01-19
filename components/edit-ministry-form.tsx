"use client"

import type React from "react"
import { useState } from "react"
import { useRouter } from "next/navigation"
import { updateMinistry, deleteMinistry } from "@/app/actions/ministries"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { Trash2 } from "lucide-react"

interface EditMinistryFormProps {
  ministry: any
  leaders: Array<{ id: number; full_name: string; email: string }>
}

export function EditMinistryForm({ ministry, leaders }: EditMinistryFormProps) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const [leaderId, setLeaderId] = useState(ministry.leader_id?.toString() || "")
  const [isActive, setIsActive] = useState(ministry.is_active)
  const router = useRouter()

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setLoading(true)
    setError("")

    const formData = new FormData(e.currentTarget)
    // Ensure is_active is properly set as string "true" or "false"
    formData.set("is_active", isActive.toString())
    // Handle leader_id - if "none" or empty, set to empty string
    if (leaderId === "none" || !leaderId) {
      formData.set("leader_id", "")
    } else {
      formData.set("leader_id", leaderId)
    }

    const result = await updateMinistry(ministry.id, formData)

    if (result.error) {
      setError(result.error)
      setLoading(false)
    } else {
      router.push("/dashboard/ministries")
    }
  }

  async function handleDelete() {
    if (!confirm("Are you sure you want to delete this ministry?")) return

    setLoading(true)
    const result = await deleteMinistry(ministry.id)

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
        <Input id="name" name="name" defaultValue={ministry.name} required disabled={loading} />
      </div>

      <div className="space-y-2">
        <Label htmlFor="description">Description</Label>
        <Textarea
          id="description"
          name="description"
          defaultValue={ministry.description || ""}
          placeholder="Brief description of the ministry..."
          disabled={loading}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="leader_id">Ministry Leader</Label>
        <Select name="leader_id" value={leaderId} onValueChange={setLeaderId}>
          <SelectTrigger className="w-full">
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

      <div className="flex items-center space-x-2">
        <Switch id="is_active" checked={isActive} onCheckedChange={setIsActive} />
        <Label htmlFor="is_active">Active Ministry</Label>
      </div>

      <div className="flex flex-col sm:flex-row gap-3 sm:gap-4">
        <Button type="submit" disabled={loading} className="w-full sm:w-auto">
          {loading ? "Saving..." : "Save Changes"}
        </Button>
        <Button type="button" variant="outline" onClick={() => router.back()} disabled={loading} className="w-full sm:w-auto">
          Cancel
        </Button>
        <Button type="button" variant="destructive" onClick={handleDelete} disabled={loading} className="w-full sm:w-auto sm:ml-auto">
          <Trash2 className="h-4 w-4 mr-2" />
          Delete
        </Button>
      </div>
    </form>
  )
}
