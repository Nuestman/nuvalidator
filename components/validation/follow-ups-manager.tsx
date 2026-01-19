"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { createFollowUp, updateFollowUp, deleteFollowUp } from "@/app/actions/validation"
import { Loader2, Plus, Trash2, CheckCircle2 } from "lucide-react"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { format } from "date-fns"

interface FollowUpsManagerProps {
  interviewId: number
  initialFollowUps: Array<{
    id: number
    action_type: string
    action_description: string | null
    due_date: Date | null
    completed: boolean
    completed_at: Date | null
    notes: string | null
  }>
}

export function FollowUpsManager({ interviewId, initialFollowUps }: FollowUpsManagerProps) {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const [success, setSuccess] = useState("")
  
  // Follow-ups state
  const [followUps, setFollowUps] = useState(initialFollowUps)
  const [newFollowUp, setNewFollowUp] = useState({
    action_type: "",
    action_description: "",
    due_date: "",
    notes: "",
  })

  async function handleAddFollowUp() {
    if (!newFollowUp.action_type) {
      setError("Action type is required")
      return
    }

    setLoading(true)
    setError("")
    setSuccess("")

    const formData = new FormData()
    formData.append("interview_id", interviewId.toString())
    formData.append("action_type", newFollowUp.action_type)
    formData.append("action_description", newFollowUp.action_description)
    if (newFollowUp.due_date) {
      formData.append("due_date", newFollowUp.due_date)
    }
    formData.append("notes", newFollowUp.notes)

    const result = await createFollowUp(formData)

    if (result.error) {
      setError(result.error)
      setLoading(false)
    } else {
      setFollowUps([...followUps, result.followUp!])
      setNewFollowUp({
        action_type: "",
        action_description: "",
        due_date: "",
        notes: "",
      })
      setSuccess("Follow-up added successfully!")
      setLoading(false)
      setTimeout(() => setSuccess(""), 3000)
      router.refresh()
    }
  }

  async function handleToggleFollowUp(followUpId: number, completed: boolean) {
    setLoading(true)
    setError("")
    const result = await updateFollowUp(followUpId, { completed })
    if (result.success) {
      setFollowUps(followUps.map(fu => fu.id === followUpId ? { ...fu, completed, completed_at: completed ? new Date() : null } : fu))
      setSuccess(completed ? "Follow-up marked as completed!" : "Follow-up marked as pending!")
      setTimeout(() => setSuccess(""), 3000)
      router.refresh()
    } else {
      setError(result.error || "Failed to update follow-up")
    }
    setLoading(false)
  }

  async function handleDeleteFollowUp(followUpId: number) {
    if (!confirm("Are you sure you want to delete this follow-up?")) return
    
    setLoading(true)
    setError("")
    const result = await deleteFollowUp(followUpId)
    if (result.success) {
      setFollowUps(followUps.filter(fu => fu.id !== followUpId))
      setSuccess("Follow-up deleted successfully!")
      setTimeout(() => setSuccess(""), 3000)
      router.refresh()
    } else {
      setError(result.error || "Failed to delete follow-up")
    }
    setLoading(false)
  }

  return (
    <div className="space-y-6">
      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {success && (
        <Alert>
          <AlertDescription>{success}</AlertDescription>
        </Alert>
      )}

      {/* Existing Follow-ups */}
      <Card>
        <CardHeader>
          <CardTitle>Follow-up Actions</CardTitle>
          <CardDescription>
            Manage follow-up actions for this interview
          </CardDescription>
        </CardHeader>
        <CardContent>
          {followUps.length === 0 ? (
            <p className="text-sm text-muted-foreground">No follow-ups yet. Add one below.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b">
                    <th className="text-left p-4 font-medium w-12">#</th>
                    <th className="text-left p-4 font-medium">Action Type</th>
                    <th className="text-left p-4 font-medium">Description</th>
                    <th className="text-left p-4 font-medium">Due Date</th>
                    <th className="text-left p-4 font-medium">Status</th>
                    <th className="text-left p-4 font-medium">Notes</th>
                    <th className="text-right p-4 font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {followUps.map((fu, index) => (
                    <tr key={fu.id} className="border-b hover:bg-muted/50">
                      <td className="p-4 font-medium">{index + 1}</td>
                      <td className="p-4 font-medium">{fu.action_type}</td>
                      <td className="p-4">{fu.action_description || "—"}</td>
                      <td className="p-4">
                        {fu.due_date ? format(new Date(fu.due_date), "MMM d, yyyy") : "—"}
                      </td>
                      <td className="p-4">
                        <div className="flex flex-col gap-1">
                          <Badge variant={fu.completed ? "default" : "secondary"}>
                            {fu.completed ? "Completed" : "Pending"}
                          </Badge>
                          {fu.completed_at && (
                            <span className="text-xs text-muted-foreground">
                              {format(new Date(fu.completed_at), "MMM d, yyyy")}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="p-4 text-sm text-muted-foreground">
                        {fu.notes || "—"}
                      </td>
                      <td className="p-4">
                        <div className="flex justify-end gap-2">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => handleToggleFollowUp(fu.id, !fu.completed)}
                            disabled={loading}
                          >
                            {fu.completed ? (
                              <>
                                <CheckCircle2 className="h-4 w-4 mr-1" />
                                Pending
                              </>
                            ) : (
                              <>
                                <CheckCircle2 className="h-4 w-4 mr-1" />
                                Complete
                              </>
                            )}
                          </Button>
                          <Button
                            type="button"
                            variant="destructive"
                            size="sm"
                            onClick={() => handleDeleteFollowUp(fu.id)}
                            disabled={loading}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Add New Follow-up */}
      <Card>
        <CardHeader>
          <CardTitle>Add New Follow-up</CardTitle>
          <CardDescription>
            Create a new follow-up action for this interview
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="new_action_type">Action Type *</Label>
              <Select
                value={newFollowUp.action_type}
                onValueChange={(value) => setNewFollowUp({ ...newFollowUp, action_type: value })}
                disabled={loading}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select action type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="send_thank_you">Send Thank You</SelectItem>
                  <SelectItem value="request_introduction">Request Introduction</SelectItem>
                  <SelectItem value="schedule_follow_up">Schedule Follow-up</SelectItem>
                  <SelectItem value="send_resources">Send Resources</SelectItem>
                  <SelectItem value="check_in">Check In</SelectItem>
                  <SelectItem value="other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="new_due_date">Due Date</Label>
              <Input
                id="new_due_date"
                type="date"
                value={newFollowUp.due_date}
                onChange={(e) => setNewFollowUp({ ...newFollowUp, due_date: e.target.value })}
                disabled={loading}
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="new_action_description">Description</Label>
            <Input
              id="new_action_description"
              placeholder="Brief description of the action..."
              value={newFollowUp.action_description}
              onChange={(e) => setNewFollowUp({ ...newFollowUp, action_description: e.target.value })}
              disabled={loading}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="new_followup_notes">Notes</Label>
            <Textarea
              id="new_followup_notes"
              placeholder="Additional notes..."
              value={newFollowUp.notes}
              onChange={(e) => setNewFollowUp({ ...newFollowUp, notes: e.target.value })}
              disabled={loading}
            />
          </div>
          <Button
            type="button"
            onClick={handleAddFollowUp}
            disabled={loading || !newFollowUp.action_type}
          >
            {loading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Adding...
              </>
            ) : (
              <>
                <Plus className="h-4 w-4 mr-2" />
                Add Follow-up
              </>
            )}
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}

