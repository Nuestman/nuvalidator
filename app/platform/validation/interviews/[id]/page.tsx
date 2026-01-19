import { getCustomerInterview } from "@/app/actions/validation"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { notFound } from "next/navigation"
import { format } from "date-fns"
import { ArrowLeft, CheckCircle2, Clock, FileText, AlertCircle, Edit } from "lucide-react"
import Link from "next/link"
import { InterviewDetailsView } from "@/components/validation/interview-details-view"

export const dynamic = 'force-dynamic'

export default async function InterviewDetailPage({ 
  params 
}: { 
  params: Promise<{ id: string }> 
}) {
  const { id } = await params
  const interviewId = Number.parseInt(id)
  
  if (isNaN(interviewId)) {
    notFound()
  }

  const result = await getCustomerInterview(interviewId)
  
  if (!result.success || !result.interview) {
    notFound()
  }

  const interview = result.interview
  const painPoints = result.painPoints || []
  const solutions = result.solutions || []
  const quotes = result.quotes || []
  const followUps = result.followUps || []

  const getStatusBadge = () => {
    switch (interview.status) {
      case "completed":
        return (
          <Badge variant="default" className="bg-green-600">
            <CheckCircle2 className="h-3 w-3 mr-1" />
            Completed
          </Badge>
        )
      case "scheduled":
        return (
          <Badge variant="secondary">
            <Clock className="h-3 w-3 mr-1" />
            Scheduled
          </Badge>
        )
      case "cancelled":
        return (
          <Badge variant="destructive">
            <AlertCircle className="h-3 w-3 mr-1" />
            Cancelled
          </Badge>
        )
      case "no_show":
        return (
          <Badge variant="outline">
            <FileText className="h-3 w-3 mr-1" />
            No Show
          </Badge>
        )
      default:
        return <Badge variant="secondary">{interview.status}</Badge>
    }
  }

  const getCommitmentBadge = () => {
    if (!interview.commitment_level) return null
    
    switch (interview.commitment_level) {
      case "high":
        return (
          <Badge variant="default" className="bg-green-600">
            High Commitment
          </Badge>
        )
      case "medium":
        return (
          <Badge variant="secondary">
            Medium Commitment
          </Badge>
        )
      case "low":
        return (
          <Badge variant="outline">
            Low Commitment
          </Badge>
        )
      default:
        return null
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" asChild>
            <Link href="/platform/validation">
              <ArrowLeft className="h-4 w-4" />
            </Link>
          </Button>
          <div>
            <h1 className="text-3xl font-bold">Interview Details</h1>
            <p className="text-muted-foreground mt-1">
              {interview.interviewee_name || "Unnamed"} - {interview.church_name || "No church name"}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {getStatusBadge()}
          {getCommitmentBadge()}
          <Button asChild variant="outline">
            <Link href={`/platform/validation/interviews/${interviewId}/edit`}>
              <Edit className="h-4 w-4 mr-2" />
              Edit Interview
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link href={`/platform/validation/interviews/${interviewId}/follow-ups`}>
              Manage Follow-ups
            </Link>
          </Button>
        </div>
      </div>

      {/* Basic Information */}
      <Card>
        <CardHeader>
          <CardTitle>Basic Information</CardTitle>
          <CardDescription>
            Interview and contact details
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <p className="text-sm font-medium text-muted-foreground mb-1">Interviewee Name</p>
              <p className="text-sm">{interview.interviewee_name || "Not provided"}</p>
            </div>
            <div>
              <p className="text-sm font-medium text-muted-foreground mb-1">Email</p>
              <p className="text-sm">
                {interview.interviewee_email ? (
                  <a href={`mailto:${interview.interviewee_email}`} className="text-primary hover:underline">
                    {interview.interviewee_email}
                  </a>
                ) : (
                  "Not provided"
                )}
              </p>
            </div>
            <div>
              <p className="text-sm font-medium text-muted-foreground mb-1">Role</p>
              <p className="text-sm">{interview.interviewee_role || "Not provided"}</p>
            </div>
            <div>
              <p className="text-sm font-medium text-muted-foreground mb-1">Church Name</p>
              <p className="text-sm">{interview.church_name || "Not provided"}</p>
            </div>
            {interview.church_size && (
              <div>
                <p className="text-sm font-medium text-muted-foreground mb-1">Church Size</p>
                <p className="text-sm">{interview.church_size}</p>
              </div>
            )}
            {interview.location && (
              <div>
                <p className="text-sm font-medium text-muted-foreground mb-1">Location</p>
                <p className="text-sm">{interview.location}</p>
              </div>
            )}
            <div>
              <p className="text-sm font-medium text-muted-foreground mb-1">Interview Date</p>
              <p className="text-sm">{format(new Date(interview.interview_date), "PPP 'at' p")}</p>
            </div>
            {interview.interviewer_name && (
              <div>
                <p className="text-sm font-medium text-muted-foreground mb-1">Interviewer</p>
                <p className="text-sm">{interview.interviewer_name}</p>
              </div>
            )}
            {interview.validation_score !== null && (
              <div>
                <p className="text-sm font-medium text-muted-foreground mb-1">Validation Score</p>
                <p className="text-sm font-semibold">{interview.validation_score}/10</p>
              </div>
            )}
            {interview.early_launch_interest && (
              <div>
                <p className="text-sm font-medium text-muted-foreground mb-1">Early Launch Interest</p>
                <Badge variant="default" className="bg-primary">
                  Interested
                </Badge>
                {interview.early_launch_email && (
                  <p className="text-sm mt-1">
                    <a href={`mailto:${interview.early_launch_email}`} className="text-primary hover:underline">
                      {interview.early_launch_email}
                    </a>
                  </p>
                )}
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Interview Details View */}
      <InterviewDetailsView
        painPoints={painPoints}
        solutions={solutions}
        quotes={quotes}
        followUps={followUps}
        notes={interview.notes}
      />
    </div>
  )
}

