"use client"

import type React from "react"
import { useState } from "react"
import { useRouter } from "next/navigation"
import { addMinistryMember, removeMinistryMember } from "@/app/actions/ministries"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { X } from "lucide-react"
import { Badge } from "@/components/ui/badge"

interface MinistryMembersManagerProps {
  ministryId: number
  currentMembers: Array<{
    id: number
    member_id: number
    member_name: string
    email: string | null
    role: string | null
    is_active: boolean
  }>
  availableMembers: Array<{ id: number; full_name: string; email: string }>
}

export function MinistryMembersManager({
  ministryId,
  currentMembers,
  availableMembers,
}: MinistryMembersManagerProps) {
  const router = useRouter()
  const [selectedMemberId, setSelectedMemberId] = useState("")
  const [role, setRole] = useState("")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")

  // Filter out members already in the ministry
  const availableToAdd = availableMembers.filter(
    (member) => !currentMembers.some((cm) => cm.member_id === member.id)
  )

  async function handleAddMember() {
    if (!selectedMemberId) {
      setError("Please select a member to add")
      return
    }

    setLoading(true)
    setError("")

    const result = await addMinistryMember(ministryId, Number.parseInt(selectedMemberId), role || undefined)

    if (result.error) {
      setError(result.error)
      setLoading(false)
    } else {
      setSelectedMemberId("")
      setRole("")
      setError("")
      setLoading(false)
      router.refresh()
    }
  }

  async function handleRemoveMember(memberId: number) {
    if (!confirm("Are you sure you want to remove this member from the ministry?")) return

    setLoading(true)
    setError("")

    const result = await removeMinistryMember(ministryId, memberId)

    if (result.error) {
      setError(result.error)
      setLoading(false)
    } else {
      setError("")
      setLoading(false)
      router.refresh()
    }
  }

  return (
    <div className="space-y-4">
      {error && (
        <div className="p-3 text-sm text-destructive bg-destructive/10 border border-destructive rounded-lg">
          {error}
        </div>
      )}

      {/* Add Member Section */}
      {availableToAdd.length > 0 && (
        <div className="space-y-3 p-4 border rounded-lg bg-muted/50">
          <Label className="text-base font-semibold">Add Member to Ministry</Label>
          <div className="flex flex-col sm:flex-row gap-2">
            <Select value={selectedMemberId} onValueChange={setSelectedMemberId}>
              <SelectTrigger className="w-full sm:flex-1 min-w-0">
                <SelectValue placeholder="Select a member..." />
              </SelectTrigger>
              <SelectContent>
                {availableToAdd.map((member) => (
                  <SelectItem key={member.id} value={member.id.toString()}>
                    {member.full_name} ({member.email})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Input
              placeholder="Role (optional)"
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className="w-full sm:w-32 flex-shrink-0"
            />
            <Button type="button" onClick={handleAddMember} disabled={loading || !selectedMemberId} className="whitespace-nowrap">
              Add
            </Button>
          </div>
        </div>
      )}

      {/* Current Members List */}
      <div className="space-y-2">
        <Label className="text-base font-semibold">Current Members ({currentMembers.length})</Label>
        {currentMembers.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-4">No members assigned yet</p>
        ) : (
          <div className="space-y-2">
            {currentMembers.map((member) => (
              <div
                key={member.id}
                className="flex items-center justify-between gap-2 p-3 border rounded-lg hover:bg-muted/50 transition-colors min-w-0"
              >
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="font-medium text-sm truncate">{member.member_name}</p>
                    {member.role && (
                      <Badge variant="secondary" className="text-xs flex-shrink-0">
                        {member.role}
                      </Badge>
                    )}
                    {member.is_active ? (
                      <Badge variant="default" className="text-xs bg-green-600 flex-shrink-0">
                        Active
                      </Badge>
                    ) : (
                      <Badge variant="secondary" className="text-xs flex-shrink-0">
                        Inactive
                      </Badge>
                    )}
                  </div>
                  {member.email && <p className="text-xs text-muted-foreground truncate">{member.email}</p>}
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => handleRemoveMember(member.member_id)}
                  disabled={loading}
                  className="text-destructive hover:text-destructive hover:bg-destructive/10 flex-shrink-0"
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}


