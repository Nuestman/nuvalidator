"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line } from "recharts"
import { format } from "date-fns"

interface ValidationAnalyticsProps {
  analytics: {
    interviewStats: any
    roleDistribution: Array<{ interviewee_role: string; count: number }>
    churchSizeDistribution: Array<{ church_size: string; count: number }>
    formStats: any
    painPointsFrequency: Array<{ pain_point_description: string; frequency: number; avg_severity: number }>
    solutionsFrequency: Array<{ tool_name: string; solution_type: string; frequency: number }>
    financialPainPointsCount: Record<string, number>
    monthlyTrends: Array<{ 
      month: Date
      form_submissions_count?: number
      interviews_count?: number
      total_count?: number
      count?: number
    }>
    interviewTrends: Array<{ month: Date; count: number }>
  } | null
}

const COLORS = ['#2563eb', '#7c3aed', '#dc2626', '#ea580c', '#ca8a04', '#16a34a', '#0891b2', '#db2777', '#9333ea', '#f59e0b']

export function ValidationAnalytics({ analytics }: ValidationAnalyticsProps) {
  if (!analytics || !analytics.interviewStats) {
    return (
      <Card>
        <CardContent className="py-8 text-center text-muted-foreground">
          <p>No analytics data available yet.</p>
          <p className="text-sm mt-2">Analytics will appear once you have collected interview and form submission data.</p>
        </CardContent>
      </Card>
    )
  }

  // Prepare data for charts
  const roleData = (analytics.roleDistribution || []).map(r => {
    // Format role name for display
    let displayName = r.interviewee_role || 'Unknown'
    // Replace underscores and capitalize
    displayName = displayName.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())
    return {
      name: displayName,
      value: Number(r.count) || 0,
    }
  }).filter(r => r.value > 0)

  const churchSizeData = (analytics.churchSizeDistribution || []).map(c => ({
    name: c.church_size || 'Unknown',
    value: c.count || 0,
  })).filter(c => c.value > 0)

  const painPointsData = (analytics.painPointsFrequency || []).map((p, idx) => {
    const severity = typeof p.avg_severity === 'number' 
      ? Number(p.avg_severity.toFixed(1))
      : p.avg_severity 
        ? Number(Number(p.avg_severity).toFixed(1))
        : 0
    
    return {
      name: p.pain_point_description.length > 30 
        ? p.pain_point_description.substring(0, 30) + '...' 
        : p.pain_point_description,
      frequency: p.frequency,
      severity,
      fullName: p.pain_point_description,
    }
  })

  const solutionsData = (analytics.solutionsFrequency || []).map((s, idx) => ({
    name: s.tool_name.length > 25 ? s.tool_name.substring(0, 25) + '...' : s.tool_name,
    frequency: s.frequency,
    type: s.solution_type,
    fullName: s.tool_name,
  }))

  const financialPainPointsData = Object.entries(analytics.financialPainPointsCount)
    .map(([name, count]) => ({
      name: name.length > 30 ? name.substring(0, 30) + '...' : name,
      count,
      fullName: name,
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 10)

  // Handle both old and new format for monthly trends
  const monthlyTrendsData = analytics.monthlyTrends
    .map(t => {
      // New format has form_submissions_count and interviews_count
      if ('form_submissions_count' in t && 'interviews_count' in t) {
        return {
          month: format(new Date(t.month), "MMM yyyy"),
          submissions: t.form_submissions_count,
          interviews: t.interviews_count,
        }
      }
      // Old format has just count
      return {
        month: format(new Date(t.month), "MMM yyyy"),
        submissions: (t as any).count || 0,
        interviews: 0,
      }
    })
    .reverse()

  const interviewTrendsData = analytics.interviewTrends
    .map(t => ({
      month: format(new Date(t.month), "MMM yyyy"),
      interviews: t.count,
    }))
    .reverse()

  // Use monthlyTrendsData if it has both, otherwise combine
  const combinedTrendsData = monthlyTrendsData[0]?.interviews !== undefined
    ? monthlyTrendsData
    : monthlyTrendsData.map((sub, idx) => {
        const interview = interviewTrendsData[idx]
        return {
          month: sub.month,
          submissions: sub.submissions,
          interviews: interview?.interviews || 0,
        }
      })

  const formTypeData = [
    { name: 'Pastor', value: Number(analytics.formStats?.pastor) || 0 },
    { name: 'Administrator', value: Number(analytics.formStats?.administrator) || 0 },
    { name: 'Treasurer', value: Number(analytics.formStats?.treasurer) || 0 },
  ].filter(d => d.value > 0)

  const commitmentData = [
    { name: 'High', value: Number(analytics.interviewStats?.high_commitment) || 0 },
    { name: 'Medium', value: Number(analytics.interviewStats?.medium_commitment) || 0 },
    { name: 'Low', value: Number(analytics.interviewStats?.low_commitment) || 0 },
  ].filter(d => d.value > 0)

  return (
    <div className="space-y-6">
      {/* Summary Statistics */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Total Interviews</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{analytics.interviewStats?.total || 0}</div>
            <p className="text-xs text-muted-foreground">
              {analytics.interviewStats?.completed || 0} completed
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Form Submissions</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{analytics.formStats?.total || 0}</div>
            <p className="text-xs text-muted-foreground">
              {analytics.formStats?.early_launch || 0} early launch interest
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Avg Validation Score</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {analytics.interviewStats?.avg_score 
                ? Number(analytics.interviewStats.avg_score).toFixed(1) 
                : 'N/A'}
            </div>
            <p className="text-xs text-muted-foreground">Out of 10</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">High Commitment</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{analytics.interviewStats?.high_commitment || 0}</div>
            <p className="text-xs text-muted-foreground">
              {analytics.interviewStats?.total 
                ? Math.round((analytics.interviewStats.high_commitment / analytics.interviewStats.total) * 100)
                : 0}% of interviews
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Trends Over Time */}
      <Card>
        <CardHeader>
          <CardTitle>Data Collection Trends</CardTitle>
          <CardDescription>Interviews and form submissions over time</CardDescription>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={combinedTrendsData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="month" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Line type="monotone" dataKey="interviews" stroke="#2563eb" name="Interviews" strokeWidth={2} />
              <Line type="monotone" dataKey="submissions" stroke="#7c3aed" name="Form Submissions" strokeWidth={2} />
            </LineChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Role Distribution */}
        <Card>
          <CardHeader>
            <CardTitle>Interviewee Role Distribution</CardTitle>
            <CardDescription>Breakdown by role type</CardDescription>
          </CardHeader>
          <CardContent>
            {roleData.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={roleData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {roleData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <p className="text-sm text-muted-foreground text-center py-8">No role data available</p>
            )}
          </CardContent>
        </Card>

        {/* Church Size Distribution */}
        <Card>
          <CardHeader>
            <CardTitle>Church Size Distribution</CardTitle>
            <CardDescription>Breakdown by church size</CardDescription>
          </CardHeader>
          <CardContent>
            {churchSizeData.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={churchSizeData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="value" fill="#2563eb" />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <p className="text-sm text-muted-foreground text-center py-8">No church size data available</p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Top Pain Points */}
      <Card>
        <CardHeader>
          <CardTitle>Top Pain Points</CardTitle>
          <CardDescription>Most frequently mentioned pain points with average severity</CardDescription>
        </CardHeader>
        <CardContent>
          {painPointsData.length > 0 ? (
            <div className="space-y-4">
              <ResponsiveContainer width="100%" height={400}>
                <BarChart data={painPointsData} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis type="number" />
                  <YAxis dataKey="name" type="category" width={200} />
                  <Tooltip 
                    formatter={(value: any, name: string, props: any) => {
                      if (name === 'frequency') return `${value} mentions`
                      if (name === 'severity') return `Avg severity: ${value}/4`
                      return value
                    }}
                    contentStyle={{ backgroundColor: 'rgba(255, 255, 255, 0.95)' }}
                  />
                  <Legend />
                  <Bar dataKey="frequency" fill="#dc2626" name="Frequency" />
                  <Bar dataKey="severity" fill="#ea580c" name="Avg Severity" />
                </BarChart>
              </ResponsiveContainer>
              
              <div className="mt-4">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b">
                      <th className="text-left p-2">Pain Point</th>
                      <th className="text-right p-2">Frequency</th>
                      <th className="text-right p-2">Avg Severity</th>
                    </tr>
                  </thead>
                  <tbody>
                    {painPointsData.map((p, idx) => (
                      <tr key={idx} className="border-b hover:bg-muted/50">
                        <td className="p-2">{p.fullName}</td>
                        <td className="text-right p-2 font-medium">{p.frequency}</td>
                        <td className="text-right p-2">{p.severity}/4</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground text-center py-8">No pain point data available</p>
          )}
        </CardContent>
      </Card>

      {/* Current Solutions */}
      <Card>
        <CardHeader>
          <CardTitle>Current Solutions in Use</CardTitle>
          <CardDescription>Most frequently mentioned tools and solutions</CardDescription>
        </CardHeader>
        <CardContent>
          {solutionsData.length > 0 ? (
            <div className="space-y-4">
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={solutionsData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis 
                    dataKey="name" 
                    angle={-45}
                    textAnchor="end"
                    height={100}
                  />
                  <YAxis />
                  <Tooltip 
                    formatter={(value: any) => `${value} mentions`}
                    contentStyle={{ backgroundColor: 'rgba(255, 255, 255, 0.95)' }}
                  />
                  <Bar dataKey="frequency" fill="#16a34a" />
                </BarChart>
              </ResponsiveContainer>
              
              <div className="mt-4">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b">
                      <th className="text-left p-2">Tool/Solution</th>
                      <th className="text-left p-2">Type</th>
                      <th className="text-right p-2">Frequency</th>
                    </tr>
                  </thead>
                  <tbody>
                    {solutionsData.map((s, idx) => (
                      <tr key={idx} className="border-b hover:bg-muted/50">
                        <td className="p-2">{s.fullName}</td>
                        <td className="p-2">
                          <span className="text-xs bg-muted px-2 py-1 rounded">
                            {s.type.replace('_', ' ')}
                          </span>
                        </td>
                        <td className="text-right p-2 font-medium">{s.frequency}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground text-center py-8">No solution data available</p>
          )}
        </CardContent>
      </Card>

      {/* Form Submission Analysis */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Form Type Distribution */}
        <Card>
          <CardHeader>
            <CardTitle>Form Type Distribution</CardTitle>
            <CardDescription>Breakdown by form type</CardDescription>
          </CardHeader>
          <CardContent>
            {formTypeData.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={formTypeData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {formTypeData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <p className="text-sm text-muted-foreground text-center py-8">No form type data available</p>
            )}
          </CardContent>
        </Card>

        {/* Commitment Level */}
        <Card>
          <CardHeader>
            <CardTitle>Commitment Level Distribution</CardTitle>
            <CardDescription>Breakdown by commitment level</CardDescription>
          </CardHeader>
          <CardContent>
            {commitmentData.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={commitmentData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {commitmentData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <p className="text-sm text-muted-foreground text-center py-8">No commitment data available</p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Financial Pain Points from Forms */}
      {financialPainPointsData.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Financial Pain Points (From Forms)</CardTitle>
            <CardDescription>Most common financial pain points from online form submissions</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={financialPainPointsData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis 
                  dataKey="name" 
                  angle={-45}
                  textAnchor="end"
                  height={100}
                />
                <YAxis />
                <Tooltip 
                  formatter={(value: any) => `${value} mentions`}
                  contentStyle={{ backgroundColor: 'rgba(255, 255, 255, 0.95)' }}
                />
                <Bar dataKey="count" fill="#dc2626" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}

      {/* Descriptive Statistics Table */}
      <Card>
        <CardHeader>
          <CardTitle>Descriptive Statistics</CardTitle>
          <CardDescription>Key metrics and statistics</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b">
                  <th className="text-left p-4 font-medium">Metric</th>
                  <th className="text-right p-4 font-medium">Value</th>
                  <th className="text-left p-4 font-medium">Description</th>
                </tr>
              </thead>
              <tbody>
                <tr className="border-b hover:bg-muted/50">
                  <td className="p-4 font-medium">Total Interviews</td>
                  <td className="text-right p-4">{analytics.interviewStats?.total || 0}</td>
                  <td className="p-4 text-muted-foreground">Total number of customer interviews conducted</td>
                </tr>
                <tr className="border-b hover:bg-muted/50">
                  <td className="p-4 font-medium">Completion Rate</td>
                  <td className="text-right p-4">
                    {analytics.interviewStats?.total 
                      ? `${Math.round((analytics.interviewStats.completed / analytics.interviewStats.total) * 100)}%`
                      : '0%'}
                  </td>
                  <td className="p-4 text-muted-foreground">Percentage of interviews completed</td>
                </tr>
                <tr className="border-b hover:bg-muted/50">
                  <td className="p-4 font-medium">Average Validation Score</td>
                  <td className="text-right p-4">
                    {analytics.interviewStats?.avg_score 
                      ? Number(analytics.interviewStats.avg_score).toFixed(2)
                      : 'N/A'}
                  </td>
                  <td className="p-4 text-muted-foreground">Average validation score out of 10</td>
                </tr>
                <tr className="border-b hover:bg-muted/50">
                  <td className="p-4 font-medium">High Commitment Rate</td>
                  <td className="text-right p-4">
                    {analytics.interviewStats?.total 
                      ? `${Math.round((analytics.interviewStats.high_commitment / analytics.interviewStats.total) * 100)}%`
                      : '0%'}
                  </td>
                  <td className="p-4 text-muted-foreground">Percentage of interviews with high commitment</td>
                </tr>
                <tr className="border-b hover:bg-muted/50">
                  <td className="p-4 font-medium">Total Form Submissions</td>
                  <td className="text-right p-4">{analytics.formStats?.total || 0}</td>
                  <td className="p-4 text-muted-foreground">Total number of online form submissions</td>
                </tr>
                <tr className="border-b hover:bg-muted/50">
                  <td className="p-4 font-medium">Early Launch Interest Rate</td>
                  <td className="text-right p-4">
                    {analytics.formStats?.total 
                      ? `${Math.round((analytics.formStats.early_launch / analytics.formStats.total) * 100)}%`
                      : '0%'}
                  </td>
                  <td className="p-4 text-muted-foreground">Percentage of submissions expressing early launch interest</td>
                </tr>
                <tr className="border-b hover:bg-muted/50">
                  <td className="p-4 font-medium">Unique Pain Points</td>
                  <td className="text-right p-4">{analytics.painPointsFrequency.length}</td>
                  <td className="p-4 text-muted-foreground">Number of unique pain points identified</td>
                </tr>
                <tr className="border-b hover:bg-muted/50">
                  <td className="p-4 font-medium">Unique Solutions</td>
                  <td className="text-right p-4">{analytics.solutionsFrequency.length}</td>
                  <td className="p-4 text-muted-foreground">Number of unique tools/solutions mentioned</td>
                </tr>
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

