import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { CreateInterviewForm } from "@/components/validation/create-interview-form"

export const dynamic = 'force-dynamic'

export default function NewInterviewPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">New Customer Interview</h1>
        <p className="text-muted-foreground mt-1">
          Record a one-on-one interview with a customer or stakeholder
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Interview Details</CardTitle>
          <CardDescription>
            Fill in the details from your customer interview
          </CardDescription>
        </CardHeader>
        <CardContent>
          <CreateInterviewForm />
        </CardContent>
      </Card>
    </div>
  )
}

