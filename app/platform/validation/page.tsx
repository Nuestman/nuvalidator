import { listCustomerInterviews, listOnlineFormSubmissions, getValidationInsights, getEarlyLaunchList, getLaunchDate, getValidationAnalytics } from "@/app/actions/validation"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import Link from "next/link"
import { ClipboardCheck, Users, FileText, TrendingUp, Plus, ExternalLink } from "lucide-react"
import { format } from "date-fns"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { LaunchCountdownCard } from "@/components/validation/launch-countdown-card"
import { SendLaunchAnnouncementsButton } from "@/components/validation/send-launch-announcements-button"
import { ValidationAnalytics } from "@/components/validation/validation-analytics"

export const dynamic = 'force-dynamic'

export default async function ValidationPage() {
  const [interviewsResult, submissionsResult, insightsResult, earlyLaunchResult, launchDateResult, analyticsResult] = await Promise.all([
    listCustomerInterviews(),
    listOnlineFormSubmissions(),
    getValidationInsights(),
    getEarlyLaunchList(),
    getLaunchDate(),
    getValidationAnalytics(),
  ])

  const interviews = interviewsResult.success ? interviewsResult.interviews : []
  const submissions = submissionsResult.success ? submissionsResult.submissions : []
  const insights = insightsResult.success ? insightsResult : null
  const earlyLaunchList = earlyLaunchResult.success ? earlyLaunchResult.list : []
  const launchDate = launchDateResult.success ? launchDateResult.launchDate : null
  const announcementSent = launchDateResult.success ? launchDateResult.announcementSent : false
  const analytics = analyticsResult.success ? analyticsResult : null

  const stats = {
    totalInterviews: interviews.length,
    completedInterviews: interviews.filter(i => i.status === "completed").length,
    totalSubmissions: submissions.length,
    pendingSubmissions: submissions.filter(s => s.status === "submitted").length,
    highCommitment: interviews.filter(i => i.commitment_level === "high").length,
    earlyLaunchInterest: earlyLaunchList.length,
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Customer Validation</h1>
          <p className="text-muted-foreground mt-1">
            Track interviews, form submissions, and validation insights
          </p>
        </div>
        <div className="flex gap-2">
          <Button asChild>
            <Link href="/platform/validation/interviews/new">
              <Plus className="h-4 w-4 mr-2" />
              New Interview
            </Link>
          </Button>
          <Button variant="outline" asChild>
            <Link href="/validation" target="_blank">
              <ExternalLink className="h-4 w-4 mr-2" />
              View Form
            </Link>
          </Button>
          <Button variant="outline" asChild>
            <Link href="/platform/validation/share" target="_blank">
              <ExternalLink className="h-4 w-4 mr-2" />
              Get Shareable Link
            </Link>
          </Button>
        </div>
      </div>

      {/* Launch Countdown Card */}
      <LaunchCountdownCard launchDate={launchDate} announcementSent={announcementSent} />

      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-5">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Interviews</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalInterviews}</div>
            <p className="text-xs text-muted-foreground">
              {stats.completedInterviews} completed
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Form Submissions</CardTitle>
            <FileText className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalSubmissions}</div>
            <p className="text-xs text-muted-foreground">
              {stats.pendingSubmissions} pending review
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">High Commitment</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.highCommitment}</div>
            <p className="text-xs text-muted-foreground">
              Strong validation signals
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pain Points</CardTitle>
            <ClipboardCheck className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {insights?.painPointPatterns?.length || 0}
            </div>
            <p className="text-xs text-muted-foreground">
              Patterns identified
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Current Solutions</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {insights?.solutionsAnalysis?.length || 0}
            </div>
            <p className="text-xs text-muted-foreground">
              Tools tracked
            </p>
          </CardContent>
        </Card>

        <Card className="border-primary/50 bg-primary/5">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Early Launch List</CardTitle>
            <ClipboardCheck className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-primary">{stats.earlyLaunchInterest}</div>
            <p className="text-xs text-muted-foreground">
              Churches interested in early access
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Main Content Tabs */}
      <Tabs defaultValue="interviews" className="space-y-4">
        <TabsList>
          <TabsTrigger value="interviews">
            Interviews ({interviews.length})
          </TabsTrigger>
          <TabsTrigger value="submissions">
            Form Submissions ({submissions.length})
          </TabsTrigger>
          <TabsTrigger value="early-launch">
            Early Launch ({stats.earlyLaunchInterest})
          </TabsTrigger>
          <TabsTrigger value="insights">
            Insights & Patterns
          </TabsTrigger>
          <TabsTrigger value="analytics">
            Analytics
          </TabsTrigger>
        </TabsList>

        <TabsContent value="interviews" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Customer Interviews</CardTitle>
              <CardDescription>
                One-on-one interviews with pastors, administrators, and treasurers
              </CardDescription>
            </CardHeader>
            <CardContent>
              {interviews.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <Users className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>No interviews yet. Start by creating your first interview.</p>
                  <Button asChild className="mt-4">
                    <Link href="/platform/validation/interviews/new">
                      <Plus className="h-4 w-4 mr-2" />
                      Create Interview
                    </Link>
                  </Button>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b">
                        <th className="text-left p-4 font-medium w-12">#</th>
                        <th className="text-left p-4 font-medium">Name</th>
                        <th className="text-left p-4 font-medium">Church</th>
                        <th className="text-left p-4 font-medium">Role</th>
                        <th className="text-left p-4 font-medium">Type</th>
                        <th className="text-left p-4 font-medium">Status</th>
                        <th className="text-left p-4 font-medium">Date</th>
                        <th className="text-left p-4 font-medium">Score</th>
                        <th className="text-right p-4 font-medium">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {interviews.map((interview, index) => (
                        <tr key={interview.id} className="border-b hover:bg-muted/50">
                          <td className="p-4 font-medium">{index + 1}</td>
                          <td className="p-4 font-medium">
                            {interview.interviewee_name || "Unnamed"}
                          </td>
                          <td className="p-4">
                            {interview.church_name || "—"}
                            {interview.church_size && (
                              <span className="text-muted-foreground text-sm ml-1">
                                ({interview.church_size})
                              </span>
                            )}
                          </td>
                          <td className="p-4">{interview.interviewee_role || "—"}</td>
                          <td className="p-4">
                            <Badge variant="outline">
                              {interview.interview_type === "one_on_one" ? "One-on-One" : "Online Form"}
                            </Badge>
                          </td>
                          <td className="p-4">
                            <div className="flex items-center gap-2 flex-wrap">
                              <Badge
                                variant={
                                  interview.status === "completed"
                                    ? "default"
                                    : interview.status === "scheduled"
                                    ? "secondary"
                                    : "destructive"
                                }
                              >
                                {interview.status}
                              </Badge>
                              {interview.commitment_level && (
                                <Badge
                                  variant={
                                    interview.commitment_level === "high"
                                      ? "default"
                                      : interview.commitment_level === "medium"
                                      ? "secondary"
                                      : "outline"
                                  }
                                >
                                  {interview.commitment_level}
                                </Badge>
                              )}
                            </div>
                          </td>
                          <td className="p-4">
                            {format(new Date(interview.interview_date), "MMM d, yyyy")}
                          </td>
                          <td className="p-4">
                            {interview.validation_score !== null ? (
                              <span className="font-medium">{interview.validation_score}/10</span>
                            ) : (
                              "—"
                            )}
                          </td>
                          <td className="p-4">
                            <div className="flex justify-end">
                              <Button asChild variant="outline" size="sm">
                                <Link href={`/platform/validation/interviews/${interview.id}`}>
                                  View
                                </Link>
                              </Button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="submissions" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Online Form Submissions</CardTitle>
              <CardDescription>
                Responses from the online validation form
              </CardDescription>
            </CardHeader>
            <CardContent>
              {submissions.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <FileText className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>No form submissions yet.</p>
                  <Button asChild variant="outline" className="mt-4">
                    <Link href="/validation/form" target="_blank">
                      <ExternalLink className="h-4 w-4 mr-2" />
                      View Form
                    </Link>
                  </Button>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b">
                        <th className="text-left p-4 font-medium w-12">#</th>
                        <th className="text-left p-4 font-medium">Name</th>
                        <th className="text-left p-4 font-medium">Church</th>
                        <th className="text-left p-4 font-medium">Email</th>
                        <th className="text-left p-4 font-medium">Type</th>
                        <th className="text-left p-4 font-medium">Status</th>
                        <th className="text-left p-4 font-medium">Submitted</th>
                        <th className="text-right p-4 font-medium">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {submissions.map((submission, index) => (
                        <tr key={submission.id} className="border-b hover:bg-muted/50">
                          <td className="p-4 font-medium">{index + 1}</td>
                          <td className="p-4 font-medium">
                            {submission.submitter_name || "Anonymous"}
                          </td>
                          <td className="p-4">
                            {submission.church_name || "—"}
                            {submission.church_size && (
                              <span className="text-muted-foreground text-sm ml-1">
                                ({submission.church_size})
                              </span>
                            )}
                          </td>
                          <td className="p-4">
                            {submission.submitter_email ? (
                              <a href={`mailto:${submission.submitter_email}`} className="text-primary hover:underline">
                                {submission.submitter_email}
                              </a>
                            ) : (
                              "—"
                            )}
                          </td>
                          <td className="p-4">
                            <Badge variant="outline">{submission.form_type}</Badge>
                          </td>
                          <td className="p-4">
                            <Badge
                              variant={
                                submission.status === "submitted"
                                  ? "secondary"
                                  : submission.status === "reviewed"
                                  ? "default"
                                  : "outline"
                              }
                            >
                              {submission.status}
                            </Badge>
                          </td>
                          <td className="p-4">
                            {format(new Date(submission.created_at), "MMM d, yyyy")}
                          </td>
                          <td className="p-4">
                            <div className="flex justify-end">
                              <Button asChild variant="outline" size="sm">
                                <Link href={`/platform/validation/submissions/${submission.id}`}>
                                  View
                                </Link>
                              </Button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="early-launch" className="space-y-4">
          <Card>
            <CardHeader>
              <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
                <div>
                  <CardTitle>Early Launch List</CardTitle>
                  <CardDescription>
                    Churches that have expressed interest in being notified when ChurchMGT launches
                  </CardDescription>
                </div>
                {earlyLaunchList.length > 0 && (
                  <SendLaunchAnnouncementsButton
                    recipientCount={earlyLaunchList.length}
                    announcementSent={announcementSent}
                  />
                )}
              </div>
            </CardHeader>
            <CardContent>
              {earlyLaunchList.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <ClipboardCheck className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>No early launch interest yet.</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b">
                        <th className="text-left p-4 font-medium w-12">#</th>
                        <th className="text-left p-4 font-medium">Name</th>
                        <th className="text-left p-4 font-medium">Church</th>
                        <th className="text-left p-4 font-medium">Email</th>
                        <th className="text-left p-4 font-medium">Size</th>
                        <th className="text-left p-4 font-medium">Location</th>
                        <th className="text-left p-4 font-medium">Date</th>
                        <th className="text-right p-4 font-medium">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {earlyLaunchList.map((item, index) => (
                        <tr key={`${item.form_type}-${item.id}`} className="border-b hover:bg-muted/50">
                          <td className="p-4 font-medium">{index + 1}</td>
                          <td className="p-4 font-medium">
                            {item.submitter_name || "Anonymous"}
                          </td>
                          <td className="p-4">
                            {item.church_name ? (
                              <Badge variant="secondary">{item.church_name}</Badge>
                            ) : (
                              "—"
                            )}
                          </td>
                          <td className="p-4">
                            {item.contact_email ? (
                              <a href={`mailto:${item.contact_email}`} className="text-primary hover:underline">
                                {item.contact_email}
                              </a>
                            ) : (
                              "—"
                            )}
                          </td>
                          <td className="p-4">{item.church_size || "—"}</td>
                          <td className="p-4">{item.location || "—"}</td>
                          <td className="p-4">
                            {format(new Date(item.created_at), "MMM d, yyyy")}
                          </td>
                          <td className="p-4">
                            <div className="flex justify-end">
                              <Button asChild variant="outline" size="sm">
                                <Link href={item.form_type === 'interview' 
                                  ? `/platform/validation/interviews/${item.id}`
                                  : `/platform/validation/submissions/${item.id}`}>
                                  View
                                </Link>
                              </Button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="insights" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Top Pain Points</CardTitle>
                <CardDescription>
                  Most frequently mentioned pain points
                </CardDescription>
              </CardHeader>
              <CardContent>
                {insights?.painPointPatterns?.length ? (
                  <div className="space-y-3">
                    {insights.painPointPatterns.slice(0, 10).map((pattern: any, idx: number) => (
                      <div key={idx} className="flex items-start justify-between p-3 border rounded-lg">
                        <div className="flex-1">
                          <p className="font-medium text-sm">{pattern.pain_point_description}</p>
                          <div className="flex items-center gap-2 mt-1">
                            <Badge variant="outline" className="text-xs">
                              {pattern.frequency} mentions
                            </Badge>
                            <Badge
                              variant={
                                pattern.avg_severity >= 3
                                  ? "destructive"
                                  : pattern.avg_severity >= 2
                                  ? "secondary"
                                  : "outline"
                              }
                              className="text-xs"
                            >
                              {pattern.avg_severity >= 3
                                ? "High"
                                : pattern.avg_severity >= 2
                                ? "Medium"
                                : "Low"}{" "}
                              severity
                            </Badge>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground">No pain point patterns yet.</p>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Current Solutions</CardTitle>
                <CardDescription>
                  Tools churches are currently using
                </CardDescription>
              </CardHeader>
              <CardContent>
                {insights?.solutionsAnalysis?.length ? (
                  <div className="space-y-3">
                    {insights.solutionsAnalysis.slice(0, 10).map((solution: any, idx: number) => (
                      <div key={idx} className="flex items-start justify-between p-3 border rounded-lg">
                        <div className="flex-1">
                          <p className="font-medium text-sm">{solution.tool_name}</p>
                          <div className="flex items-center gap-2 mt-1">
                            <Badge variant="outline" className="text-xs">
                              {solution.solution_type}
                            </Badge>
                            <Badge variant="secondary" className="text-xs">
                              {solution.frequency} churches
                            </Badge>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground">No solution data yet.</p>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="analytics" className="space-y-4">
          <ValidationAnalytics analytics={analytics} />
        </TabsContent>
      </Tabs>
    </div>
  )
}

