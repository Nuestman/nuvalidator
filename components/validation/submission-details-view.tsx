"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"

interface SubmissionDetailsViewProps {
  responses: Record<string, any>
}

export function SubmissionDetailsView({ responses }: SubmissionDetailsViewProps) {
  if (!responses || typeof responses !== 'object') {
    return (
      <Card>
        <CardContent className="pt-6">
          <p className="text-sm text-muted-foreground">No response data available.</p>
        </CardContent>
      </Card>
    )
  }

  // Extract sections from responses
  const basicInfo = {
    form_type: responses.form_type,
    submitter_name: responses.submitter_name,
    submitter_email: responses.submitter_email,
    church_name: responses.church_name,
    church_size: responses.church_size,
    location: responses.location,
  }

  const financial = {
    current_financial_tools: responses.current_financial_tools,
    financial_tools_other: responses.financial_tools_other,
    financial_pain_points: responses.financial_pain_points,
    financial_pain_points_other: responses.financial_pain_points_other,
    financial_reporting_frequency: responses.financial_reporting_frequency,
    financial_reporting_time: responses.financial_reporting_time,
  }

  const memberManagement = {
    current_member_tools: responses.current_member_tools,
    member_tools_other: responses.member_tools_other,
    member_tracking_challenges: responses.member_tracking_challenges,
    member_tracking_challenges_other: responses.member_tracking_challenges_other,
  }

  const attendance = {
    attendance_tracking_method: responses.attendance_tracking_method,
    attendance_tracking_method_other: responses.attendance_tracking_method_other,
    attendance_tracking_challenges: responses.attendance_tracking_challenges,
    attendance_tracking_challenges_other: responses.attendance_tracking_challenges_other,
    attendance_frequency_need: responses.attendance_frequency_need,
  }

  const reporting = {
    reporting_recipients: responses.reporting_recipients,
    reporting_recipients_other: responses.reporting_recipients_other,
    reporting_challenges: responses.reporting_challenges,
    reporting_challenges_other: responses.reporting_challenges_other,
  }

  const budget = {
    software_budget_range: responses.software_budget_range,
    decision_maker: responses.decision_maker,
    decision_maker_other: responses.decision_maker_other,
  }

  const additional = responses.additional_thoughts

  const renderArrayField = (label: string, value: string[] | undefined) => {
    if (!value || value.length === 0) return null
    return (
      <div className="space-y-2">
        <p className="text-sm font-medium text-muted-foreground">{label}</p>
        <div className="flex flex-wrap gap-2">
          {value.map((item, idx) => (
            <Badge key={idx} variant="secondary">{item}</Badge>
          ))}
        </div>
      </div>
    )
  }

  const renderTextField = (label: string, value: string | undefined) => {
    if (!value) return null
    return (
      <div className="space-y-1">
        <p className="text-sm font-medium text-muted-foreground">{label}</p>
        <p className="text-sm">{value}</p>
      </div>
    )
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Submission Responses</CardTitle>
        <CardDescription>
          Detailed responses from the validation form
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="financial" className="w-full">
          <TabsList className="grid w-full grid-cols-5">
            <TabsTrigger value="financial">Financial</TabsTrigger>
            <TabsTrigger value="members">Members</TabsTrigger>
            <TabsTrigger value="attendance">Attendance</TabsTrigger>
            <TabsTrigger value="reporting">Reporting</TabsTrigger>
            <TabsTrigger value="budget">Budget</TabsTrigger>
          </TabsList>

          <TabsContent value="financial" className="space-y-4 mt-4">
            {renderArrayField("Current Financial Tools", financial.current_financial_tools)}
            {renderTextField("Other Financial Tools", financial.financial_tools_other)}
            {renderArrayField("Financial Pain Points", financial.financial_pain_points)}
            {renderTextField("Other Pain Points", financial.financial_pain_points_other)}
            {renderTextField("Reporting Frequency", financial.financial_reporting_frequency)}
            {renderTextField("Time to Create Reports", financial.financial_reporting_time)}
          </TabsContent>

          <TabsContent value="members" className="space-y-4 mt-4">
            {renderArrayField("Current Member Tools", memberManagement.current_member_tools)}
            {renderTextField("Other Member Tools", memberManagement.member_tools_other)}
            {renderArrayField("Member Tracking Challenges", memberManagement.member_tracking_challenges)}
            {renderTextField("Other Challenges", memberManagement.member_tracking_challenges_other)}
          </TabsContent>

          <TabsContent value="attendance" className="space-y-4 mt-4">
            {renderTextField("Attendance Tracking Method", attendance.attendance_tracking_method)}
            {renderTextField("Other Method", attendance.attendance_tracking_method_other)}
            {renderArrayField("Attendance Tracking Challenges", attendance.attendance_tracking_challenges)}
            {renderTextField("Other Challenges", attendance.attendance_tracking_challenges_other)}
            {renderTextField("Frequency of Attendance Checks", attendance.attendance_frequency_need)}
          </TabsContent>

          <TabsContent value="reporting" className="space-y-4 mt-4">
            {renderArrayField("Reporting Recipients", reporting.reporting_recipients)}
            {renderTextField("Other Recipients", reporting.reporting_recipients_other)}
            {renderArrayField("Reporting Challenges", reporting.reporting_challenges)}
            {renderTextField("Other Challenges", reporting.reporting_challenges_other)}
          </TabsContent>

          <TabsContent value="budget" className="space-y-4 mt-4">
            {renderTextField("Software Budget Range", budget.software_budget_range)}
            {renderTextField("Decision Maker", budget.decision_maker)}
            {renderTextField("Other Decision Maker", budget.decision_maker_other)}
          </TabsContent>
        </Tabs>

        {additional && (
          <div className="mt-6 pt-6 border-t space-y-2">
            <p className="text-sm font-medium text-muted-foreground">Additional Thoughts</p>
            <p className="text-sm whitespace-pre-wrap">{additional}</p>
          </div>
        )}

        {responses.early_launch_interest && (
          <div className="mt-6 pt-6 border-t">
            <div className="flex items-center gap-2 p-3 bg-primary/10 border border-primary/20 rounded-lg">
              <Badge variant="default" className="bg-green-600">
                ✓ Early Launch Interest
              </Badge>
              <p className="text-sm text-muted-foreground">
                {responses.early_launch_email 
                  ? `Contact email: ${responses.early_launch_email}`
                  : "Interested in being notified when ChurchMGT launches"}
              </p>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

