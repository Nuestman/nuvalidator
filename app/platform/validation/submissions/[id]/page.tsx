import { getOnlineFormSubmission, updateFormSubmissionStatus } from "@/app/actions/validation"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { notFound } from "next/navigation"
import { format } from "date-fns"
import { ArrowLeft, CheckCircle2, Clock, FileText, Edit } from "lucide-react"
import Link from "next/link"
import { SubmissionDetailsView } from "@/components/validation/submission-details-view"
import { SubmissionStatusActions } from "@/components/validation/submission-status-actions"

export const dynamic = 'force-dynamic'

export default async function SubmissionDetailPage({ 
  params 
}: { 
  params: Promise<{ id: string }> 
}) {
  const { id } = await params
  const submissionId = Number.parseInt(id)
  
  if (isNaN(submissionId)) {
    notFound()
  }

  const result = await getOnlineFormSubmission(submissionId)
  
  if (!result.success || !result.submission) {
    notFound()
  }

  const submission = result.submission
  const followUps = result.followUps || []
  const pendingFollowUps = followUps.filter(fu => !fu.completed).length

  const getStatusBadge = () => {
    switch (submission.status) {
      case "submitted":
        return (
          <Badge variant="secondary" className="bg-yellow-100 text-yellow-800 border-yellow-300">
            <Clock className="h-3 w-3 mr-1" />
            Submitted
          </Badge>
        )
      case "reviewed":
        return (
          <Badge variant="default" className="bg-blue-600">
            <CheckCircle2 className="h-3 w-3 mr-1" />
            Reviewed
          </Badge>
        )
      case "followed_up":
        return (
          <Badge variant="default" className="bg-green-600">
            <CheckCircle2 className="h-3 w-3 mr-1" />
            Followed Up
          </Badge>
        )
      case "archived":
        return (
          <Badge variant="outline">
            <FileText className="h-3 w-3 mr-1" />
            Archived
          </Badge>
        )
      default:
        return <Badge variant="secondary">{submission.status}</Badge>
    }
  }

  const getFormTypeLabel = (type: string) => {
    switch (type) {
      case "pastor":
        return "Pastor/Church Leader"
      case "administrator":
        return "Church Administrator"
      case "treasurer":
        return "Treasurer/Finance Manager"
      default:
        return type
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
            <h1 className="text-3xl font-bold">Form Submission Details</h1>
            <p className="text-muted-foreground mt-1">
              View and manage submission from {submission.submitter_name || "Anonymous"}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {getStatusBadge()}
          <Button asChild variant="outline">
            <Link href={`/platform/validation/submissions/${submissionId}/follow-ups`}>
              <Edit className="h-4 w-4 mr-2" />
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
            Contact and church details
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <p className="text-sm font-medium text-muted-foreground mb-1">Submitter Name</p>
              <p className="text-sm">{submission.submitter_name || "Not provided"}</p>
            </div>
            <div>
              <p className="text-sm font-medium text-muted-foreground mb-1">Email</p>
              <p className="text-sm">
                {submission.submitter_email ? (
                  <a href={`mailto:${submission.submitter_email}`} className="text-primary hover:underline">
                    {submission.submitter_email}
                  </a>
                ) : (
                  "Not provided"
                )}
              </p>
            </div>
            <div>
              <p className="text-sm font-medium text-muted-foreground mb-1">Role</p>
              <p className="text-sm">{getFormTypeLabel(submission.form_type)}</p>
              {submission.submitter_role && (
                <p className="text-xs text-muted-foreground mt-1">{submission.submitter_role}</p>
              )}
            </div>
            <div>
              <p className="text-sm font-medium text-muted-foreground mb-1">Church Name</p>
              <p className="text-sm">{submission.church_name || "Not provided"}</p>
            </div>
            {submission.church_size && (
              <div>
                <p className="text-sm font-medium text-muted-foreground mb-1">Church Size</p>
                <p className="text-sm">{submission.church_size}</p>
              </div>
            )}
            {submission.location && (
              <div>
                <p className="text-sm font-medium text-muted-foreground mb-1">Location</p>
                <p className="text-sm">{submission.location}</p>
              </div>
            )}
            <div>
              <p className="text-sm font-medium text-muted-foreground mb-1">Submitted</p>
              <p className="text-sm">{format(new Date(submission.created_at), "PPP 'at' p")}</p>
            </div>
            {submission.reviewed_at && (
              <div>
                <p className="text-sm font-medium text-muted-foreground mb-1">Reviewed</p>
                <p className="text-sm">
                  {format(new Date(submission.reviewed_at), "PPP 'at' p")}
                  {submission.reviewer_name && (
                    <span className="text-muted-foreground"> by {submission.reviewer_name}</span>
                  )}
                </p>
              </div>
            )}
            {submission.early_launch_interest && (
              <div className="md:col-span-2">
                <p className="text-sm font-medium text-muted-foreground mb-1">Early Launch Interest</p>
                <div className="flex items-center gap-2">
                  <Badge variant="default" className="bg-green-600">
                    ✓ Interested in Early Launch
                  </Badge>
                  {submission.early_launch_email && (
                    <span className="text-sm text-muted-foreground">
                      ({submission.early_launch_email})
                    </span>
                  )}
                </div>
              </div>
            )}
            {followUps.length > 0 && (
              <div className="md:col-span-2">
                <p className="text-sm font-medium text-muted-foreground mb-1">Follow-ups</p>
                <div className="flex items-center gap-2">
                  <Badge variant={pendingFollowUps > 0 ? "secondary" : "default"}>
                    {followUps.length} total
                    {pendingFollowUps > 0 && ` (${pendingFollowUps} pending)`}
                  </Badge>
                </div>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Submission Responses */}
      <SubmissionDetailsView responses={submission.responses} />

      {/* Status Management */}
      <SubmissionStatusActions submission={submission} />

      {/* Notes */}
      {submission.notes && (
        <Card>
          <CardHeader>
            <CardTitle>Notes</CardTitle>
            <CardDescription>
              Internal notes about this submission
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm whitespace-pre-wrap">{submission.notes}</p>
          </CardContent>
        </Card>
      )}
    </div>
  )
}

