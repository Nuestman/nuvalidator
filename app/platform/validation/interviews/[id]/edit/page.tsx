import { getCustomerInterview } from "@/app/actions/validation"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { notFound } from "next/navigation"
import { EditInterviewForm } from "@/components/validation/edit-interview-form"

export const dynamic = 'force-dynamic'

export default async function EditInterviewPage({ 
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

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Edit Interview</h1>
        <p className="text-muted-foreground mt-1">
          Update interview details
        </p>
      </div>

      <EditInterviewForm
        interview={interview}
        painPoints={painPoints}
        solutions={solutions}
        quotes={quotes}
      />
    </div>
  )
}

