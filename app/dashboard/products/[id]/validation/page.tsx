import { getProduct } from "@/app/actions/products"
import { redirect, notFound } from "next/navigation"
import { listCustomerInterviews, listOnlineFormSubmissions, getValidationInsights, getEarlyLaunchList, getLaunchDate, getValidationAnalytics } from "@/app/actions/validation"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import Link from "next/link"
import { ClipboardCheck, Users, FileText, TrendingUp, Plus, ExternalLink, ArrowLeft } from "lucide-react"
import { format } from "date-fns"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { LaunchCountdownCard } from "@/components/validation/launch-countdown-card"
import { SendLaunchAnnouncementsButton } from "@/components/validation/send-launch-announcements-button"
import { ValidationAnalytics } from "@/components/validation/validation-analytics"

export const dynamic = "force-dynamic"

export default async function ProductValidationPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = await params
  const productId = parseInt(resolvedParams.id)
  if (isNaN(productId)) {
    notFound()
  }

  const productResult = await getProduct(productId)

  if ("error" in productResult) {
    if (productResult.error === "Unauthorized") {
      redirect("/login")
    }
    notFound()
  }

  const { product } = productResult

  // Fetch validation data for this product
  const [interviewsResult, submissionsResult, insightsResult, earlyLaunchResult, launchDateResult, analyticsResult] = await Promise.all([
    listCustomerInterviews(productId),
    listOnlineFormSubmissions(productId),
    getValidationInsights(productId),
    getEarlyLaunchList(productId),
    getLaunchDate(productId),
    getValidationAnalytics(productId),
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
        <div className="flex items-center gap-4">
          <Link href={`/dashboard/products/${product.id}`}>
            <Button variant="ghost" size="icon">
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </Link>
          <div>
            <h1 className="text-3xl font-bold">Validation Dashboard</h1>
            <p className="text-muted-foreground">
              Validating: <span className="font-semibold text-foreground">{product.name}</span>
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          <Button asChild>
            <Link href={`/dashboard/products/${product.id}/validation/interviews/new`}>
              <Plus className="h-4 w-4 mr-2" />
              New Interview
            </Link>
          </Button>
          <Button variant="outline" asChild>
            <Link href={`/validation/${product.slug}`} target="_blank">
              <ExternalLink className="h-4 w-4 mr-2" />
              View Form
            </Link>
          </Button>
          <Button variant="outline" asChild>
            <Link href={`/dashboard/products/${product.id}/validation/share`} target="_blank">
              <ExternalLink className="h-4 w-4 mr-2" />
              Get Shareable Link
            </Link>
          </Button>
        </div>
      </div>

      {/* Launch Countdown Card */}
      <LaunchCountdownCard launchDate={launchDate} announcementSent={announcementSent} productId={productId} />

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
            <CardTitle className="text-sm font-medium">Early Launch</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.earlyLaunchInterest}</div>
            <p className="text-xs text-muted-foreground">
              Interested organizations
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Tabs */}
      <Tabs defaultValue="interviews" className="space-y-4">
        <TabsList>
          <TabsTrigger value="interviews">Interviews</TabsTrigger>
          <TabsTrigger value="submissions">Form Submissions</TabsTrigger>
          <TabsTrigger value="early-launch">Early Launch</TabsTrigger>
          <TabsTrigger value="insights">Insights & Patterns</TabsTrigger>
          <TabsTrigger value="analytics">Analytics</TabsTrigger>
        </TabsList>

        <TabsContent value="interviews" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Customer Interviews</CardTitle>
              <CardDescription>One-on-one interviews conducted</CardDescription>
            </CardHeader>
            <CardContent>
              {interviews.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  No interviews yet. Create your first interview to get started.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b">
                        <th className="text-left p-4 font-medium">#</th>
                        <th className="text-left p-4 font-medium">Name</th>
                        <th className="text-left p-4 font-medium">Organization</th>
                        <th className="text-left p-4 font-medium">Role</th>
                        <th className="text-left p-4 font-medium">Date</th>
                        <th className="text-left p-4 font-medium">Status</th>
                        <th className="text-left p-4 font-medium">Score</th>
                        <th className="text-left p-4 font-medium">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {interviews.map((interview, index) => (
                        <tr key={interview.id} className="border-b hover:bg-muted/50">
                          <td className="p-4">{index + 1}</td>
                          <td className="p-4 font-medium">
                            {interview.interviewee_name || "Anonymous"}
                          </td>
                          <td className="p-4">{interview.organization_name || "-"}</td>
                          <td className="p-4">
                            <Badge variant="outline">{interview.interviewee_role || "-"}</Badge>
                          </td>
                          <td className="p-4">{format(new Date(interview.interview_date), "MMM d, yyyy")}</td>
                          <td className="p-4">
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
                          </td>
                          <td className="p-4">
                            {interview.validation_score !== null ? (
                              <span className="font-medium">{interview.validation_score}/10</span>
                            ) : (
                              "-"
                            )}
                          </td>
                          <td className="p-4">
                            <Link href={`/dashboard/products/${product.id}/validation/interviews/${interview.id}`}>
                              <Button variant="ghost" size="sm">View</Button>
                            </Link>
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
              <CardTitle>Form Submissions</CardTitle>
              <CardDescription>Online form responses</CardDescription>
            </CardHeader>
            <CardContent>
              {submissions.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  No form submissions yet. Share the form link to collect responses.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b">
                        <th className="text-left p-4 font-medium">#</th>
                        <th className="text-left p-4 font-medium">Name</th>
                        <th className="text-left p-4 font-medium">Organization</th>
                        <th className="text-left p-4 font-medium">Type</th>
                        <th className="text-left p-4 font-medium">Date</th>
                        <th className="text-left p-4 font-medium">Status</th>
                        <th className="text-left p-4 font-medium">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {submissions.map((submission, index) => (
                        <tr key={submission.id} className="border-b hover:bg-muted/50">
                          <td className="p-4">{index + 1}</td>
                          <td className="p-4 font-medium">
                            {submission.submitter_name || "Anonymous"}
                          </td>
                          <td className="p-4">{submission.organization_name || "-"}</td>
                          <td className="p-4">
                            <Badge variant="outline">{submission.form_type}</Badge>
                          </td>
                          <td className="p-4">{format(new Date(submission.created_at), "MMM d, yyyy")}</td>
                          <td className="p-4">
                            <Badge
                              variant={
                                submission.status === "reviewed"
                                  ? "default"
                                  : submission.status === "submitted"
                                  ? "secondary"
                                  : "outline"
                              }
                            >
                              {submission.status}
                            </Badge>
                          </td>
                          <td className="p-4">
                            <Link href={`/dashboard/products/${product.id}/validation/submissions/${submission.id}`}>
                              <Button variant="ghost" size="sm">View</Button>
                            </Link>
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
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Early Launch List</CardTitle>
                  <CardDescription>Organizations interested in early access</CardDescription>
                </div>
                {earlyLaunchList.length > 0 && (
                  <SendLaunchAnnouncementsButton 
                    productId={product.id}
                    recipientCount={earlyLaunchList.length}
                    announcementSent={announcementSent}
                  />
                )}
              </div>
            </CardHeader>
            <CardContent>
              {earlyLaunchList.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  No early launch interest yet.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b">
                        <th className="text-left p-4 font-medium">#</th>
                        <th className="text-left p-4 font-medium">Name</th>
                        <th className="text-left p-4 font-medium">Email</th>
                        <th className="text-left p-4 font-medium">Organization</th>
                        <th className="text-left p-4 font-medium">Type</th>
                        <th className="text-left p-4 font-medium">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {earlyLaunchList.map((item, index) => (
                        <tr key={`${item.form_type}-${item.id}`} className="border-b hover:bg-muted/50">
                          <td className="p-4">{index + 1}</td>
                          <td className="p-4 font-medium">
                            {item.submitter_name || "Anonymous"}
                          </td>
                          <td className="p-4">{item.contact_email || "-"}</td>
                          <td className="p-4">{item.organization_name || "-"}</td>
                          <td className="p-4">
                            <Badge variant="outline">{item.form_type || "interview"}</Badge>
                          </td>
                          <td className="p-4">
                            <Link href={item.form_type === "interview" 
                              ? `/dashboard/products/${product.id}/validation/interviews/${item.id}`
                              : `/dashboard/products/${product.id}/validation/submissions/${item.id}`
                            }>
                              <Button variant="ghost" size="sm">View</Button>
                            </Link>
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
          {insights ? (
            <div className="grid gap-4 md:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardTitle>Top Pain Points</CardTitle>
                  <CardDescription>Most frequently mentioned challenges</CardDescription>
                </CardHeader>
                <CardContent>
                  {insights.painPointPatterns && insights.painPointPatterns.length > 0 ? (
                    <div className="space-y-3">
                      {insights.painPointPatterns.slice(0, 10).map((pattern, index) => (
                        <div key={index} className="flex items-start justify-between">
                          <div className="flex-1">
                            <p className="text-sm font-medium">{pattern.pain_point_description}</p>
                            <p className="text-xs text-muted-foreground">
                              Mentioned by {pattern.frequency} {pattern.frequency === 1 ? "respondent" : "respondents"}
                            </p>
                          </div>
                          <Badge variant="outline">{pattern.frequency}</Badge>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-muted-foreground">No pain points identified yet.</p>
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Current Solutions</CardTitle>
                  <CardDescription>Tools and methods currently in use</CardDescription>
                </CardHeader>
                <CardContent>
                  {insights.solutionsAnalysis && insights.solutionsAnalysis.length > 0 ? (
                    <div className="space-y-3">
                      {insights.solutionsAnalysis.slice(0, 10).map((solution, index) => (
                        <div key={index} className="flex items-start justify-between">
                          <div className="flex-1">
                            <p className="text-sm font-medium">{solution.tool_name}</p>
                            <p className="text-xs text-muted-foreground">
                              Used by {solution.frequency} {solution.frequency === 1 ? "organization" : "organizations"}
                            </p>
                          </div>
                          <Badge variant="outline">{solution.frequency}</Badge>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-muted-foreground">No solutions data yet.</p>
                  )}
                </CardContent>
              </Card>
            </div>
          ) : (
            <Card>
              <CardContent className="pt-6">
                <p className="text-center text-muted-foreground">No insights available yet.</p>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="analytics" className="space-y-4">
          {analytics ? (
            <ValidationAnalytics analytics={analytics} />
          ) : (
            <Card>
              <CardContent className="pt-6">
                <p className="text-center text-muted-foreground">No analytics data available yet.</p>
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>
    </div>
  )
}
