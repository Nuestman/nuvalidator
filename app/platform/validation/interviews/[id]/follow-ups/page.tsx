import { getCustomerInterview } from "@/app/actions/validation"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { notFound } from "next/navigation"
import { ArrowLeft } from "lucide-react"
import Link from "next/link"
import { FollowUpsManager } from "@/components/validation/follow-ups-manager"

export const dynamic = 'force-dynamic'

export default async function FollowUpsPage({ 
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
  const followUps = result.followUps || []

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" asChild>
            <Link href={`/platform/validation/interviews/${interviewId}`}>
              <ArrowLeft className="h-4 w-4" />
            </Link>
          </Button>
          <div>
            <h1 className="text-3xl font-bold">Manage Follow-ups</h1>
            <p className="text-muted-foreground mt-1">
              {interview.interviewee_name || "Unnamed"} - {interview.church_name || "No church name"}
            </p>
          </div>
        </div>
      </div>

      <FollowUpsManager interviewId={interviewId} initialFollowUps={followUps} />
    </div>
  )
}

