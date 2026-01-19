import { getOnlineFormSubmission } from "@/app/actions/validation"
import { Button } from "@/components/ui/button"
import { notFound } from "next/navigation"
import { ArrowLeft } from "lucide-react"
import Link from "next/link"
import { SubmissionFollowUpsManager } from "@/components/validation/submission-follow-ups-manager"

export const dynamic = 'force-dynamic'

export default async function SubmissionFollowUpsPage({ 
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

  const followUps = result.followUps || []

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" asChild>
          <Link href={`/platform/validation/submissions/${submissionId}`}>
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </Button>
        <div>
          <h1 className="text-3xl font-bold">Manage Follow-ups</h1>
          <p className="text-muted-foreground mt-1">
            Submission from {result.submission.submitter_name || "Anonymous"} - {result.submission.church_name || "No church name"}
          </p>
        </div>
      </div>

      {/* Follow-ups Manager */}
      <SubmissionFollowUpsManager 
        submissionId={submissionId}
        initialFollowUps={followUps}
      />
    </div>
  )
}

