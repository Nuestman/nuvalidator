"use client"

import type React from "react"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { createEvent } from "@/app/actions/events"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"

interface NewEventFormProps {
  ministries: any[]
  eventTypes?: Array<{ id: number; name: string; description: string | null }>
}

export function NewEventForm({ ministries, eventTypes = [] }: NewEventFormProps) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const [eventType, setEventType] = useState("")
  const [ministryId, setMinistryId] = useState("")
  const [registrationRequired, setRegistrationRequired] = useState(false)
  const router = useRouter()

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setLoading(true)
    setError("")

    const formData = new FormData(e.currentTarget)
    const result = await createEvent(formData)

    if (result.error) {
      setError(result.error)
      setLoading(false)
    } else {
      router.push("/dashboard/events")
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {error && (
        <div className="p-3 text-sm text-destructive bg-destructive/10 border border-destructive rounded-lg">
          {error}
        </div>
      )}

      <div className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="title">Event Title *</Label>
          <Input id="title" name="title" placeholder="Sunday Service" required disabled={loading} />
        </div>

        <div className="space-y-2">
          <Label htmlFor="description">Description</Label>
          <Textarea
            id="description"
            name="description"
            placeholder="Brief description of the event"
            rows={3}
            disabled={loading}
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="event_type">Event Type *</Label>
            <Select value={eventType} onValueChange={setEventType} required>
              <SelectTrigger>
                <SelectValue placeholder="Select type" />
              </SelectTrigger>
              <SelectContent>
                {eventTypes.length > 0 ? (
                  eventTypes.map((type) => (
                    <SelectItem key={type.id} value={type.name}>
                      {type.name.charAt(0).toUpperCase() + type.name.slice(1)}
                    </SelectItem>
                  ))
                ) : (
                  // Fallback to hardcoded values if event types not loaded
                  <>
                    <SelectItem value="service">Service</SelectItem>
                    <SelectItem value="meeting">Meeting</SelectItem>
                    <SelectItem value="conference">Conference</SelectItem>
                    <SelectItem value="outreach">Outreach</SelectItem>
                    <SelectItem value="fellowship">Fellowship</SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                  </>
                )}
              </SelectContent>
            </Select>
            <input type="hidden" name="event_type" value={eventType} />
          </div>

          <div className="space-y-2">
            <Label htmlFor="ministry_id">Ministry (Optional)</Label>
            <Select value={ministryId} onValueChange={setMinistryId}>
              <SelectTrigger>
                <SelectValue placeholder="Select ministry" />
              </SelectTrigger>
              <SelectContent>
                {ministries.map((ministry) => (
                  <SelectItem key={ministry.id} value={ministry.id.toString()}>
                    {ministry.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <input type="hidden" name="ministry_id" value={ministryId} />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="start_date">Start Date & Time *</Label>
            <Input id="start_date" name="start_date" type="datetime-local" required disabled={loading} />
          </div>

          <div className="space-y-2">
            <Label htmlFor="end_date">End Date & Time *</Label>
            <Input id="end_date" name="end_date" type="datetime-local" required disabled={loading} />
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="location">Location</Label>
          <Input id="location" name="location" placeholder="Main Sanctuary" disabled={loading} />
        </div>

        <div className="space-y-2">
          <Label htmlFor="max_attendees">Max Attendees (Optional)</Label>
          <Input
            id="max_attendees"
            name="max_attendees"
            type="number"
            min="1"
            placeholder="Leave empty for unlimited"
            disabled={loading}
          />
        </div>

        <div className="flex items-center justify-between">
          <div className="space-y-0.5">
            <Label htmlFor="registration_required">Registration Required</Label>
            <p className="text-sm text-muted-foreground">Require members to register for this event</p>
          </div>
          <Switch id="registration_required" checked={registrationRequired} onCheckedChange={setRegistrationRequired} />
          <input type="hidden" name="registration_required" value={registrationRequired.toString()} />
        </div>
      </div>

      <div className="flex gap-4">
        <Button type="submit" disabled={loading}>
          {loading ? "Creating..." : "Create Event"}
        </Button>
        <Button type="button" variant="outline" onClick={() => router.back()} disabled={loading}>
          Cancel
        </Button>
      </div>
    </form>
  )
}
