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
import { createSubmissionFollowUp, updateSubmissionFollowUp, deleteSubmissionFollowUp } from "@/app/actions/validation"
import { Loader2, Plus, Trash2, CheckCircle2 } from "lucide-react"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { format } from "date-fns"

interface SubmissionFollowUpsManagerProps {
  submissionId: number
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

export function SubmissionFollowUpsManager({ submissionId, initialFollowUps }: SubmissionFollowUpsManagerProps) {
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
    formData.append("submission_id", submissionId.toString())
    formData.append("action_type", newFollowUp.action_type)
    formData.append("action_description", newFollowUp.action_description)
    if (newFollowUp.due_date) {
      formData.append("due_date", newFollowUp.due_date)
    }
    formData.append("notes", newFollowUp.notes)

    const result = await createSubmissionFollowUp(formData)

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
    const result = await updateSubmissionFollowUp(followUpId, { completed })
    if (result.success) {
      setFollowUps(followUps.map(fu => fu.id === followUpId ? { ...fu, completed, completed_at: completed ? new Date() : null } : fu))
      setSuccess(completed ? "Follow-up marked as completed!" : "Follow-up marked as pending!")
      setTimeout(() => setSuccess(""), 3000)
      router.refresh()
    } else {
      setError(result.error || "Failed to update follow-up")
      setLoading(false)
      setTimeout(() => setError(""), 5000)
    }
  }

  async function handleDeleteFollowUp(followUpId: number) {
    if (!confirm("Are you sure you want to delete this follow-up?")) {
      return
    }

    setLoading(true)
    setError("")
    const result = await deleteSubmissionFollowUp(followUpId)
    if (result.success) {
      setFollowUps(followUps.filter(fu => fu.id !== followUpId))
      setSuccess("Follow-up deleted successfully!")
      setTimeout(() => setSuccess(""), 3000)
      router.refresh()
    } else {
      setError(result.error || "Failed to delete follow-up")
      setLoading(false)
      setTimeout(() => setError(""), 5000)
    }
  }

  const actionTypeLabels: Record<string, string> = {
    send_thank_you: "Send Thank You",
    request_introduction: "Request Introduction",
    schedule_follow_up: "Schedule Follow-up",
    send_resources: "Send Resources",
    check_in: "Check In",
    other: "Other",
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Follow-up Actions</CardTitle>
          <CardDescription>
            Track and manage follow-up actions for this submission
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Add New Follow-up */}
          <div className="space-y-4 p-4 border rounded-lg bg-muted/50">
            <h3 className="font-semibold">Add New Follow-up</h3>
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="action_type">Action Type *</Label>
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
                <Label htmlFor="due_date">Due Date</Label>
                <Input
                  id="due_date"
                  type="date"
                  value={newFollowUp.due_date}
                  onChange={(e) => setNewFollowUp({ ...newFollowUp, due_date: e.target.value })}
                  disabled={loading}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="action_description">Description</Label>
              <Textarea
                id="action_description"
                placeholder="Describe the follow-up action..."
                value={newFollowUp.action_description}
                onChange={(e) => setNewFollowUp({ ...newFollowUp, action_description: e.target.value })}
                disabled={loading}
                rows={2}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="notes">Notes</Label>
              <Textarea
                id="notes"
                placeholder="Additional notes..."
                value={newFollowUp.notes}
                onChange={(e) => setNewFollowUp({ ...newFollowUp, notes: e.target.value })}
                disabled={loading}
                rows={2}
              />
            </div>
            <Button onClick={handleAddFollowUp} disabled={loading || !newFollowUp.action_type}>
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Adding...
                </>
              ) : (
                <>
                  <Plus className="mr-2 h-4 w-4" />
                  Add Follow-up
                </>
              )}
            </Button>
          </div>

          {/* Alerts */}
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

          {/* Follow-ups List */}
          {followUps.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-8">
              No follow-ups yet. Add one above to get started.
            </p>
          ) : (
            <div className="space-y-4">
              <h3 className="font-semibold">Follow-ups ({followUps.length})</h3>
              <div className="border rounded-lg overflow-hidden">
                <table className="w-full">
                  <thead className="bg-muted">
                    <tr>
                      <th className="text-left p-3 text-sm font-medium">#</th>
                      <th className="text-left p-3 text-sm font-medium">Action</th>
                      <th className="text-left p-3 text-sm font-medium">Description</th>
                      <th className="text-left p-3 text-sm font-medium">Due Date</th>
                      <th className="text-left p-3 text-sm font-medium">Status</th>
                      <th className="text-left p-3 text-sm font-medium">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {followUps.map((followUp, idx) => (
                      <tr key={followUp.id} className="border-t hover:bg-muted/50">
                        <td className="p-3 text-sm">{idx + 1}</td>
                        <td className="p-3 text-sm">
                          <Badge variant="outline">
                            {actionTypeLabels[followUp.action_type] || followUp.action_type}
                          </Badge>
                        </td>
                        <td className="p-3 text-sm">
                          {followUp.action_description || <span className="text-muted-foreground">No description</span>}
                        </td>
                        <td className="p-3 text-sm">
                          {followUp.due_date ? (
                            format(new Date(followUp.due_date), "MMM d, yyyy")
                          ) : (
                            <span className="text-muted-foreground">No due date</span>
                          )}
                        </td>
                        <td className="p-3 text-sm">
                          <div className="flex items-center gap-2">
                            {followUp.completed ? (
                              <>
                                <CheckCircle2 className="h-4 w-4 text-green-600" />
                                <span className="text-green-600">Completed</span>
                                {followUp.completed_at && (
                                  <span className="text-xs text-muted-foreground">
                                    {format(new Date(followUp.completed_at), "MMM d")}
                                  </span>
                                )}
                              </>
                            ) : (
                              <span className="text-muted-foreground">Pending</span>
                            )}
                          </div>
                        </td>
                        <td className="p-3 text-sm">
                          <div className="flex items-center gap-2">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleToggleFollowUp(followUp.id, !followUp.completed)}
                              disabled={loading}
                            >
                              {followUp.completed ? "Mark Pending" : "Mark Complete"}
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleDeleteFollowUp(followUp.id)}
                              disabled={loading}
                              className="text-destructive hover:text-destructive"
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
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

