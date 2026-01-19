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
import { Checkbox } from "@/components/ui/checkbox"
import { updateCustomerInterview } from "@/app/actions/validation"
import { Loader2 } from "lucide-react"
import { Alert, AlertDescription } from "@/components/ui/alert"
import type { CustomerInterview } from "@/app/actions/validation"

// Pain point options
const painPointOptions = [
  "Time-consuming manual processes",
  "Difficult to create reports",
  "Data tracking is complicated",
  "Approval process is inefficient",
  "Mistakes happen frequently",
  "Can't see trends easily",
  "Hard to track new users/customers",
  "Can't see historical data easily",
  "Manual data entry",
  "Information is scattered across systems",
  "Can't generate custom reports",
  "Takes too much time to track data",
  "Hard to track patterns and trends",
  "Can't see missing or incomplete data",
  "Data gets lost or misplaced",
  "No easy way to share information",
  "Takes too long to create reports",
  "Hard to format reports properly",
  "Can't include all needed data in reports",
  "Have to recreate reports manually each time",
]

// Solution options
const solutionOptions = [
  { name: "Excel/Google Sheets", type: "financial_management" },
  { name: "QuickBooks", type: "financial_management" },
  { name: "Industry-specific software", type: "financial_management" },
  { name: "Paper/Manual tracking", type: "financial_management" },
  { name: "Other accounting software", type: "financial_management" },
  { name: "Excel/Google Sheets", type: "member_management" },
  { name: "Industry-specific software", type: "member_management" },
  { name: "Paper/Manual tracking", type: "member_management" },
  { name: "Email/Contact lists", type: "member_management" },
]

interface EditInterviewFormProps {
  interview: CustomerInterview & { interviewer_name: string | null; interviewer_email: string | null }
  painPoints: Array<{
    id: number
    pain_point_description: string
    specific_example: string | null
    frequency: string | null
    impact: string | null
    emotional_language: string | null
    workarounds_created: string | null
  }>
  solutions: Array<{
    id: number
    solution_type: string
    tool_name: string | null
    what_they_like: string | null
    what_they_hate: string | null
    why_they_chose_it: string | null
    why_they_stay: string | null
  }>
  quotes: Array<{
    id: number
    quote_text: string
    context: string | null
    category: string | null
  }>
}

export function EditInterviewForm({
  interview,
  painPoints: existingPainPoints,
  solutions: existingSolutions,
  quotes: existingQuotes,
}: EditInterviewFormProps) {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const [success, setSuccess] = useState("")
  
  // Form state - separate predefined and "other" pain points
  const existingPredefinedPainPoints = existingPainPoints
    .map(pp => pp.pain_point_description)
    .filter(pp => painPointOptions.includes(pp))
  const existingOtherPainPoints = existingPainPoints
    .map(pp => pp.pain_point_description)
    .filter(pp => !painPointOptions.includes(pp))
    .join(", ")

  const [selectedPainPoints, setSelectedPainPoints] = useState<string[]>(
    existingPredefinedPainPoints
  )
  // Separate predefined and "other" solutions
  const existingPredefinedSolutions = existingSolutions
    .filter(sol => sol.tool_name && solutionOptions.some(opt => opt.name === sol.tool_name && opt.type === sol.solution_type))
    .map(sol => ({
      name: sol.tool_name!,
      type: sol.solution_type,
    }))
  const existingOtherSolutions = existingSolutions
    .filter(sol => sol.tool_name && !solutionOptions.some(opt => opt.name === sol.tool_name && opt.type === sol.solution_type))
  
  const [selectedSolutions, setSelectedSolutions] = useState<Array<{ name: string; type: string }>>(
    existingPredefinedSolutions
  )
  const [painPointOther, setPainPointOther] = useState(existingOtherPainPoints)
  const [solutionOther, setSolutionOther] = useState(
    existingOtherSolutions.length > 0 ? existingOtherSolutions[0].tool_name || "" : ""
  )
  const [earlyLaunchInterest, setEarlyLaunchInterest] = useState(interview.early_launch_interest || false)
  const [earlyLaunchEmail, setEarlyLaunchEmail] = useState(interview.early_launch_email || "")
  const [solutionOtherType, setSolutionOtherType] = useState(
    existingOtherSolutions.length > 0 ? existingOtherSolutions[0].solution_type : "financial_management"
  )
  

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setLoading(true)
    setError("")
    setSuccess("")

    const formData = new FormData(e.currentTarget)
    
    // Add pain points and solutions as JSON
    const painPointsData = selectedPainPoints.map(pp => ({
      pain_point_description: pp,
      impact: "medium" as const,
      frequency: "occasionally" as const,
    }))
    
    if (painPointOther.trim()) {
      painPointsData.push({
        pain_point_description: painPointOther.trim(),
        impact: "medium" as const,
        frequency: "occasionally" as const,
      })
    }
    
    const solutionsData = selectedSolutions.map(sol => ({
      tool_name: sol.name,
      solution_type: sol.type,
    }))
    
    if (solutionOther.trim()) {
      solutionsData.push({
        tool_name: solutionOther.trim(),
        solution_type: solutionOtherType,
      })
    }
    
    formData.append("pain_points", JSON.stringify(painPointsData))
    formData.append("solutions", JSON.stringify(solutionsData))
    
    // Add early launch interest
    if (earlyLaunchInterest) {
      formData.append("early_launch_interest", "true")
    }
    if (earlyLaunchEmail.trim()) {
      formData.append("early_launch_email", earlyLaunchEmail.trim())
    }
    
    const result = await updateCustomerInterview(interview.id, formData)

    if (result.error) {
      setError(result.error)
      setLoading(false)
    } else {
      setSuccess("Interview updated successfully!")
      setTimeout(() => {
        router.push(`/platform/validation/interviews/${interview.id}`)
        router.refresh()
      }, 1000)
    }
  }


  // Format datetime-local value from Date
  const formatDateTimeLocal = (date: Date) => {
    const d = new Date(date)
    const year = d.getFullYear()
    const month = String(d.getMonth() + 1).padStart(2, '0')
    const day = String(d.getDate()).padStart(2, '0')
    const hours = String(d.getHours()).padStart(2, '0')
    const minutes = String(d.getMinutes()).padStart(2, '0')
    return `${year}-${month}-${day}T${hours}:${minutes}`
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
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

      {/* Basic Information */}
      <Card>
        <CardHeader>
          <CardTitle>Basic Information</CardTitle>
          <CardDescription>
            Update interview and contact details
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="interviewee_name">Interviewee Name *</Label>
              <Input
                id="interviewee_name"
                name="interviewee_name"
                placeholder="John Doe"
                defaultValue={interview.interviewee_name || ""}
                required
                disabled={loading}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="interviewee_email">Email</Label>
              <Input
                id="interviewee_email"
                name="interviewee_email"
                type="email"
                placeholder="john@example.com"
                defaultValue={interview.interviewee_email || ""}
                disabled={loading}
              />
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="interviewee_role">Role *</Label>
              <Select name="interviewee_role" defaultValue={interview.interviewee_role || ""} required disabled={loading}>
                <SelectTrigger>
                  <SelectValue placeholder="Select role" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="founder">Founder/CEO</SelectItem>
                  <SelectItem value="administrator">Administrator</SelectItem>
                  <SelectItem value="manager">Manager/Director</SelectItem>
                  <SelectItem value="user">End User</SelectItem>
                  <SelectItem value="decision_maker">Decision Maker</SelectItem>
                  <SelectItem value="other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="organization_name">Organization Name</Label>
              <Input
                id="organization_name"
                name="organization_name"
                placeholder="Acme Inc."
                defaultValue={interview.organization_name || ""}
                disabled={loading}
              />
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="organization_size">Organization Size</Label>
              <Select name="organization_size" defaultValue={interview.organization_size || ""} disabled={loading}>
                <SelectTrigger>
                  <SelectValue placeholder="Select size" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="<50">Less than 50</SelectItem>
                  <SelectItem value="50-100">50-100</SelectItem>
                  <SelectItem value="100-250">100-250</SelectItem>
                  <SelectItem value="250-500">250-500</SelectItem>
                  <SelectItem value="500+">500+</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="location">Location</Label>
              <Input
                id="location"
                name="location"
                placeholder="City, State"
                defaultValue={interview.location || ""}
                disabled={loading}
              />
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="interview_date">Interview Date *</Label>
              <Input
                id="interview_date"
                name="interview_date"
                type="datetime-local"
                defaultValue={formatDateTimeLocal(new Date(interview.interview_date))}
                required
                disabled={loading}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="status">Status *</Label>
              <Select name="status" defaultValue={interview.status} required disabled={loading}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="scheduled">Scheduled</SelectItem>
                  <SelectItem value="completed">Completed</SelectItem>
                  <SelectItem value="cancelled">Cancelled</SelectItem>
                  <SelectItem value="no_show">No Show</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="validation_score">Validation Score (0-10)</Label>
              <Input
                id="validation_score"
                name="validation_score"
                type="number"
                min="0"
                max="10"
                placeholder="7"
                defaultValue={interview.validation_score?.toString() || ""}
                disabled={loading}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="commitment_level">Commitment Level</Label>
              <Select name="commitment_level" defaultValue={interview.commitment_level || ""} disabled={loading}>
                <SelectTrigger>
                  <SelectValue placeholder="Select level" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">None</SelectItem>
                  <SelectItem value="low">Low</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="high">High</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="notes">Notes</Label>
            <Textarea
              id="notes"
              name="notes"
              placeholder="Key insights, pain points, quotes, etc..."
              className="min-h-[150px]"
              defaultValue={interview.notes || ""}
              disabled={loading}
            />
          </div>
        </CardContent>
      </Card>

      {/* Pain Points */}
      <Card>
        <CardHeader>
          <CardTitle>Pain Points</CardTitle>
          <CardDescription>
            Update pain points mentioned during the interview
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-3 md:grid-cols-2">
            {painPointOptions.map((option) => (
              <div key={option} className="flex items-center space-x-2">
                <Checkbox
                  id={`pain-${option}`}
                  checked={selectedPainPoints.includes(option)}
                  onCheckedChange={(checked) => {
                    if (checked) {
                      setSelectedPainPoints([...selectedPainPoints, option])
                    } else {
                      setSelectedPainPoints(selectedPainPoints.filter(p => p !== option))
                    }
                  }}
                  disabled={loading}
                />
                <Label
                  htmlFor={`pain-${option}`}
                  className="text-sm font-normal cursor-pointer"
                >
                  {option}
                </Label>
              </div>
            ))}
          </div>
          <div className="space-y-2 pt-2 border-t">
            <Label htmlFor="pain_point_other">Other Pain Point</Label>
            <Input
              id="pain_point_other"
              placeholder="Enter other pain point..."
              value={painPointOther}
              onChange={(e) => setPainPointOther(e.target.value)}
              disabled={loading}
            />
          </div>
        </CardContent>
      </Card>

      {/* Current Solutions */}
      <Card>
        <CardHeader>
          <CardTitle>Current Solutions</CardTitle>
          <CardDescription>
            Update the tools/solutions they're currently using
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-4">
            <div>
              <Label className="mb-2 block">Financial Management Tools</Label>
              <div className="grid gap-3 md:grid-cols-2">
                {solutionOptions
                  .filter(s => s.type === "financial_management")
                  .map((option) => (
                    <div key={option.name} className="flex items-center space-x-2">
                      <Checkbox
                        id={`sol-fin-${option.name}`}
                        checked={selectedSolutions.some(s => s.name === option.name && s.type === option.type)}
                        onCheckedChange={(checked) => {
                          if (checked) {
                            setSelectedSolutions([...selectedSolutions, option])
                          } else {
                            setSelectedSolutions(selectedSolutions.filter(s => !(s.name === option.name && s.type === option.type)))
                          }
                        }}
                        disabled={loading}
                      />
                      <Label
                        htmlFor={`sol-fin-${option.name}`}
                        className="text-sm font-normal cursor-pointer"
                      >
                        {option.name}
                      </Label>
                    </div>
                  ))}
              </div>
            </div>
            
            <div>
              <Label className="mb-2 block">Member Management Tools</Label>
              <div className="grid gap-3 md:grid-cols-2">
                {solutionOptions
                  .filter(s => s.type === "member_management")
                  .map((option) => (
                    <div key={option.name} className="flex items-center space-x-2">
                      <Checkbox
                        id={`sol-member-${option.name}`}
                        checked={selectedSolutions.some(s => s.name === option.name && s.type === option.type)}
                        onCheckedChange={(checked) => {
                          if (checked) {
                            setSelectedSolutions([...selectedSolutions, option])
                          } else {
                            setSelectedSolutions(selectedSolutions.filter(s => !(s.name === option.name && s.type === option.type)))
                          }
                        }}
                        disabled={loading}
                      />
                      <Label
                        htmlFor={`sol-member-${option.name}`}
                        className="text-sm font-normal cursor-pointer"
                      >
                        {option.name}
                      </Label>
                    </div>
                  ))}
              </div>
            </div>
          </div>
          
          <div className="space-y-2 pt-2 border-t">
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="solution_other">Other Solution/Tool</Label>
                <Input
                  id="solution_other"
                  placeholder="Enter other tool name..."
                  value={solutionOther}
                  onChange={(e) => setSolutionOther(e.target.value)}
                  disabled={loading}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="solution_other_type">Type</Label>
                <Select value={solutionOtherType} onValueChange={setSolutionOtherType} disabled={loading}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="financial_management">Financial Management</SelectItem>
                    <SelectItem value="member_management">Member Management</SelectItem>
                    <SelectItem value="reporting">Reporting</SelectItem>
                    <SelectItem value="attendance">Attendance</SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Early Launch List */}
      <Card className="border-primary/50 bg-primary/5">
        <CardHeader>
          <CardTitle>Early Launch Interest</CardTitle>
          <CardDescription>
            Would this organization like to be notified when we launch?
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center space-x-2">
            <Checkbox
              id="early_launch_interest"
              checked={earlyLaunchInterest}
              onCheckedChange={(checked) => setEarlyLaunchInterest(checked === true)}
              disabled={loading}
            />
            <Label
              htmlFor="early_launch_interest"
              className="text-sm font-normal cursor-pointer"
            >
              Yes, they'd like to be notified when the product launches
            </Label>
          </div>
          {earlyLaunchInterest && (
            <div className="space-y-2">
              <Label htmlFor="early_launch_email">Email for Launch Updates (Optional)</Label>
              <Input
                id="early_launch_email"
                type="email"
                placeholder="launch-email@example.com"
                value={earlyLaunchEmail}
                onChange={(e) => setEarlyLaunchEmail(e.target.value)}
                disabled={loading}
              />
              <p className="text-sm text-muted-foreground">
                If different from the interviewee's email above, or if they'd like updates sent to a different address
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      <div className="flex gap-4">
        <Button
          type="button"
          variant="outline"
          onClick={() => router.back()}
          disabled={loading}
        >
          Cancel
        </Button>
        <Button type="submit" disabled={loading}>
          {loading ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Saving...
            </>
          ) : (
            "Save Changes"
          )}
        </Button>
      </div>
    </form>
  )
}

