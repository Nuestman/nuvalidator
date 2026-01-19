"use client"

import { useState, useMemo } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { IncomeByCategory } from "@/components/charts/income-by-category"
import { ExpenseByCategory } from "@/components/charts/expense-by-category"
import { MonthlyTrends } from "@/components/charts/monthly-trends"
import { ReportFilters, DateRangePreset } from "@/components/report-filters"
import { ReportExportButtons } from "@/components/report-export-buttons"
import { ExportData } from "@/lib/export-utils"
import { formatCurrency } from "@/lib/currency-client"
import { format } from "date-fns"
import {
  DollarSign,
  Users,
  Calendar,
  Heart,
  Building2,
  Shield,
  Download,
  BarChart3,
  PieChart,
  TrendingUp,
} from "lucide-react"
import type { User } from "@/lib/auth"

interface ReportsPageClientProps {
  user: User
  reportType: string
  dateRange: string
  startDate?: Date
  endDate?: Date
  categoryId?: string
  currencyCode: string
  incomeCategories: { id: string; name: string }[]
  expenseCategories: { id: string; name: string }[]
  prayerCategories: { id: string; name: string }[]
  financialData: any
  memberData: any
  eventData: any
  prayerData: any
  ministryData: any
  systemData: any
}

export function ReportsPageClient({
  user,
  reportType,
  dateRange,
  startDate,
  endDate,
  categoryId,
  currencyCode,
  incomeCategories,
  expenseCategories,
  prayerCategories,
  financialData,
  memberData,
  eventData,
  prayerData,
  ministryData,
  systemData,
}: ReportsPageClientProps) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [currentDateRange, setCurrentDateRange] = useState<DateRangePreset>(
    (dateRange as DateRangePreset) || "this_month"
  )
  const [currentStartDate, setCurrentStartDate] = useState<Date | undefined>(startDate)
  const [currentEndDate, setCurrentEndDate] = useState<Date | undefined>(endDate)
  const [currentCategory, setCurrentCategory] = useState<string>(categoryId || "all")

  const handleReportTypeChange = (type: string) => {
    const params = new URLSearchParams(searchParams.toString())
    params.set("type", type)
    router.push(`/dashboard/reports?${params.toString()}`)
  }

  const handleFilterChange = () => {
    const params = new URLSearchParams()
    params.set("type", reportType)
    params.set("dateRange", currentDateRange)
    if (currentDateRange === "custom" && currentStartDate && currentEndDate) {
      params.set("startDate", currentStartDate.toISOString().split("T")[0])
      params.set("endDate", currentEndDate.toISOString().split("T")[0])
    }
    if (currentCategory !== "all") {
      params.set("category", currentCategory)
    }
    router.push(`/dashboard/reports?${params.toString()}`)
  }

  // Prepare export data based on report type
  const exportData = useMemo((): ExportData | null => {
    if (reportType === "financial" && financialData) {
      return {
        title: "Financial Report",
        headers: ["Category", "Amount", "Count"],
        rows: [
          ...financialData.incomeByCategory.map((item: any) => [
            item.name,
            formatCurrency(Number(item.total), currencyCode),
            item.count || 0,
          ]),
          ...financialData.expenseByCategory.map((item: any) => [
            item.name,
            formatCurrency(Number(item.total), currencyCode),
            item.count || 0,
          ]),
        ],
        summary: [
          { label: "Total Income", value: formatCurrency(financialData.summary.totalIncome, currencyCode) },
          { label: "Total Expenses", value: formatCurrency(financialData.summary.totalExpenses, currencyCode) },
          {
            label: "Net Balance",
            value: formatCurrency(
              financialData.summary.totalIncome - financialData.summary.totalExpenses,
              currencyCode
            ),
          },
        ],
      }
    }
    if (reportType === "members" && memberData) {
      return {
        title: "Member Report",
        headers: ["Status", "Count"],
        rows: memberData.byStatus.map((item: any) => [item.membership_status, item.count]),
        summary: [
          { label: "Total Members", value: memberData.stats.total },
          { label: "Active Members", value: memberData.stats.active },
          { label: "New Members", value: memberData.stats.new_members },
        ],
      }
    }
    if (reportType === "events" && eventData) {
      return {
        title: "Event Report",
        headers: ["Event Type", "Count"],
        rows: eventData.byType.map((item: any) => [item.event_type, item.count]),
        summary: [
          { label: "Total Events", value: eventData.stats.total },
          { label: "Completed", value: eventData.stats.completed },
          { label: "Scheduled", value: eventData.stats.scheduled },
        ],
      }
    }
    if (reportType === "prayer" && prayerData) {
      return {
        title: "Prayer Request Report",
        headers: ["Category", "Count"],
        rows: prayerData.byCategory.map((item: any) => [item.category, item.count]),
        summary: [
          { label: "Total Requests", value: prayerData.stats.total },
          { label: "Active", value: prayerData.stats.active },
          { label: "Answered", value: prayerData.stats.answered },
        ],
      }
    }
    if (reportType === "ministries" && ministryData) {
      return {
        title: "Ministry Report",
        headers: ["Ministry", "Leader", "Members"],
        rows: ministryData.ministries.map((m: any) => [
          m.name,
          m.leader_name || "N/A",
          m.member_count,
        ]),
        summary: [
          { label: "Total Ministries", value: ministryData.stats.total },
          { label: "Active", value: ministryData.stats.active },
        ],
      }
    }
    if (reportType === "system" && systemData) {
      return {
        title: "System Audit Report",
        headers: ["Action", "Count"],
        rows: systemData.byAction.map((item: any) => [item.action, item.count]),
        summary: [
          { label: "Total Logs", value: systemData.stats.total },
          { label: "Unique Users", value: systemData.stats.unique_users },
        ],
      }
    }
    return null
  }, [reportType, financialData, memberData, eventData, prayerData, ministryData, systemData, currencyCode])

  const getCategoriesForFilter = () => {
    if (reportType === "financial") {
      return [...incomeCategories, ...expenseCategories]
    }
    if (reportType === "prayer") {
      return prayerCategories
    }
    return []
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">System Reports</h1>
          <p className="text-muted-foreground">Comprehensive system-wide reports and analytics</p>
        </div>
      </div>

      <Tabs value={reportType} onValueChange={handleReportTypeChange} className="space-y-6">
        <TabsList className="grid w-full grid-cols-3 lg:grid-cols-6 h-auto gap-2">
          <TabsTrigger value="financial" className="flex items-center justify-center gap-1 sm:gap-2 text-xs sm:text-sm">
            <DollarSign className="h-3 w-3 sm:h-4 sm:w-4" />
            <span className="hidden sm:inline">Financial</span>
            <span className="sm:hidden">Finance</span>
          </TabsTrigger>
          <TabsTrigger value="members" className="flex items-center justify-center gap-1 sm:gap-2 text-xs sm:text-sm">
            <Users className="h-3 w-3 sm:h-4 sm:w-4" />
            Members
          </TabsTrigger>
          <TabsTrigger value="events" className="flex items-center justify-center gap-1 sm:gap-2 text-xs sm:text-sm">
            <Calendar className="h-3 w-3 sm:h-4 sm:w-4" />
            Events
          </TabsTrigger>
          <TabsTrigger value="prayer" className="flex items-center justify-center gap-1 sm:gap-2 text-xs sm:text-sm">
            <Heart className="h-3 w-3 sm:h-4 sm:w-4" />
            Prayer
          </TabsTrigger>
          <TabsTrigger value="ministries" className="flex items-center justify-center gap-1 sm:gap-2 text-xs sm:text-sm">
            <Building2 className="h-3 w-3 sm:h-4 sm:w-4" />
            <span className="hidden sm:inline">Ministries</span>
            <span className="sm:hidden">Ministry</span>
          </TabsTrigger>
          {user.role === "admin" && (
            <TabsTrigger value="system" className="flex items-center justify-center gap-1 sm:gap-2 text-xs sm:text-sm col-span-3 lg:col-span-1">
              <Shield className="h-3 w-3 sm:h-4 sm:w-4" />
              System
            </TabsTrigger>
          )}
        </TabsList>

        {/* Filters */}
        <ReportFilters
          dateRange={currentDateRange}
          onDateRangeChange={setCurrentDateRange}
          startDate={currentStartDate}
          endDate={currentEndDate}
          onStartDateChange={setCurrentStartDate}
          onEndDateChange={setCurrentEndDate}
          categoryFilter={currentCategory}
          onCategoryFilterChange={setCurrentCategory}
          categories={getCategoriesForFilter()}
          showCategoryFilter={reportType === "financial" || reportType === "prayer"}
        />

        <div className="flex justify-end">
          <Button onClick={handleFilterChange} variant="outline">
            Apply Filters
          </Button>
        </div>

        {/* Financial Reports */}
        <TabsContent value="financial" className="space-y-6">
          {financialData && (
            <>
              {exportData && (
                <div className="flex justify-end">
                  <ReportExportButtons
                    data={exportData}
                    filename={`financial-report-${format(new Date(), "yyyy-MM-dd")}`}
                    chartElementId="financial-trends-chart"
                    includeCharts={true}
                  />
                </div>
              )}

              <div className="grid gap-4 md:grid-cols-3">
                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm font-medium">Total Income</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold text-green-600">
                      {formatCurrency(financialData.summary.totalIncome, currencyCode)}
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">
                      {financialData.summary.incomeCount} transactions
                    </p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm font-medium">Total Expenses</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold text-destructive">
                      {formatCurrency(financialData.summary.totalExpenses, currencyCode)}
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">
                      {financialData.summary.expenseCount} transactions
                    </p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm font-medium">Net Balance</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div
                      className={`text-2xl font-bold ${
                        financialData.summary.totalIncome - financialData.summary.totalExpenses >= 0
                          ? "text-green-600"
                          : "text-destructive"
                      }`}
                    >
                      {formatCurrency(
                        financialData.summary.totalIncome - financialData.summary.totalExpenses,
                        currencyCode
                      )}
                    </div>
                  </CardContent>
                </Card>
              </div>

              <div className="grid gap-6 lg:grid-cols-2">
                <Card className="overflow-hidden">
                  <CardHeader>
                    <CardTitle>Income vs Expenses Trend</CardTitle>
                    <CardDescription>Monthly comparison</CardDescription>
                  </CardHeader>
                  <CardContent className="p-0 sm:p-6">
                    <div className="overflow-x-auto overflow-y-visible w-full" style={{ scrollbarWidth: 'thin' }}>
                      <div className="min-w-[600px] px-6 sm:px-0" id="financial-trends-chart">
                        <MonthlyTrends
                          data={financialData.monthlyTrends.map((d: any) => ({
                            month: d.month,
                            income: d.income,
                            expenses: d.expenses,
                          }))}
                          currencyCode={currencyCode}
                        />
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <div className="space-y-6">
                  <Card>
                    <CardHeader>
                      <CardTitle>Income by Category</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <IncomeByCategory
                        data={financialData.incomeByCategory.map((item: any) => ({
                          name: item.name,
                          total: item.total,
                        }))}
                        currencyCode={currencyCode}
                      />
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader>
                      <CardTitle>Expenses by Category</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <ExpenseByCategory
                        data={financialData.expenseByCategory.map((item: any) => ({
                          name: item.name,
                          total: item.total,
                        }))}
                        currencyCode={currencyCode}
                      />
                    </CardContent>
                  </Card>
                </div>
              </div>
            </>
          )}
        </TabsContent>

        {/* Member Reports */}
        <TabsContent value="members" className="space-y-6">
          {memberData && (
            <>
              {exportData && (
                <div className="flex justify-end">
                  <ReportExportButtons
                    data={exportData}
                    filename={`member-report-${format(new Date(), "yyyy-MM-dd")}`}
                  />
                </div>
              )}

              <div className="grid gap-4 md:grid-cols-4">
                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm font-medium">Total Members</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">{memberData.stats.total}</div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm font-medium">Active</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold text-green-600">{memberData.stats.active}</div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm font-medium">Inactive</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold text-muted-foreground">{memberData.stats.inactive}</div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm font-medium">New Members</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold text-blue-600">{memberData.stats.new_members}</div>
                  </CardContent>
                </Card>
              </div>

              <Card>
                <CardHeader>
                  <CardTitle>Members by Status</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    {memberData.byStatus.map((item: any) => (
                      <div key={item.membership_status} className="flex items-center justify-between p-3 border rounded-lg">
                        <span className="font-medium">{item.membership_status}</span>
                        <Badge variant="secondary">{item.count}</Badge>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              {memberData.newMembers.length > 0 && (
                <Card>
                  <CardHeader>
                    <CardTitle>New Members</CardTitle>
                    <CardDescription>Members who joined in the selected period</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2">
                      {memberData.newMembers.map((member: any) => (
                        <div key={member.id} className="flex items-center justify-between p-3 border rounded-lg">
                          <div>
                            <p className="font-medium">{member.full_name}</p>
                            <p className="text-sm text-muted-foreground">{member.email}</p>
                          </div>
                          <div className="text-right">
                            <Badge variant={member.membership_status === "active" ? "default" : "secondary"}>
                              {member.membership_status}
                            </Badge>
                            <p className="text-xs text-muted-foreground mt-1">
                              {format(new Date(member.joined_date), "MMM d, yyyy")}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}
            </>
          )}
        </TabsContent>

        {/* Event Reports */}
        <TabsContent value="events" className="space-y-6">
          {eventData && (
            <>
              {exportData && (
                <div className="flex justify-end">
                  <ReportExportButtons
                    data={exportData}
                    filename={`event-report-${format(new Date(), "yyyy-MM-dd")}`}
                  />
                </div>
              )}

              <div className="grid gap-4 md:grid-cols-4">
                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm font-medium">Total Events</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">{eventData.stats.total}</div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm font-medium">Completed</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold text-green-600">{eventData.stats.completed}</div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm font-medium">Scheduled</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold text-blue-600">{eventData.stats.scheduled}</div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm font-medium">Cancelled</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold text-destructive">{eventData.stats.cancelled}</div>
                  </CardContent>
                </Card>
              </div>

              <div className="grid gap-6 lg:grid-cols-2">
                <Card>
                  <CardHeader>
                    <CardTitle>Events by Type</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2">
                      {eventData.byType.map((item: any) => (
                        <div key={item.event_type} className="flex items-center justify-between p-3 border rounded-lg">
                          <span className="font-medium">{item.event_type}</span>
                          <Badge variant="secondary">{item.count}</Badge>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Events by Status</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2">
                      {eventData.byStatus.map((item: any) => (
                        <div key={item.status} className="flex items-center justify-between p-3 border rounded-lg">
                          <span className="font-medium">{item.status}</span>
                          <Badge variant="secondary">{item.count}</Badge>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </div>
            </>
          )}
        </TabsContent>

        {/* Prayer Request Reports */}
        <TabsContent value="prayer" className="space-y-6">
          {prayerData && (
            <>
              {exportData && (
                <div className="flex justify-end">
                  <ReportExportButtons
                    data={exportData}
                    filename={`prayer-report-${format(new Date(), "yyyy-MM-dd")}`}
                  />
                </div>
              )}

              <div className="grid gap-4 md:grid-cols-4">
                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm font-medium">Total Requests</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">{prayerData.stats.total}</div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm font-medium">Active</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold text-green-600">{prayerData.stats.active}</div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm font-medium">Answered</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold text-blue-600">{prayerData.stats.answered}</div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm font-medium">Urgent</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold text-red-600">{prayerData.stats.urgent}</div>
                  </CardContent>
                </Card>
              </div>

              <div className="grid gap-6 lg:grid-cols-3">
                <Card>
                  <CardHeader>
                    <CardTitle>By Category</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2">
                      {prayerData.byCategory.map((item: any) => (
                        <div key={item.category} className="flex items-center justify-between p-3 border rounded-lg">
                          <span className="font-medium">{item.category}</span>
                          <Badge variant="secondary">{item.count}</Badge>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>By Status</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2">
                      {prayerData.byStatus.map((item: any) => (
                        <div key={item.status} className="flex items-center justify-between p-3 border rounded-lg">
                          <span className="font-medium">{item.status}</span>
                          <Badge variant="secondary">{item.count}</Badge>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>By Priority</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2">
                      {prayerData.byPriority.map((item: any) => (
                        <div key={item.priority} className="flex items-center justify-between p-3 border rounded-lg">
                          <span className="font-medium">{item.priority}</span>
                          <Badge variant="secondary">{item.count}</Badge>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </div>
            </>
          )}
        </TabsContent>

        {/* Ministry Reports */}
        <TabsContent value="ministries" className="space-y-6">
          {ministryData && (
            <>
              {exportData && (
                <div className="flex justify-end">
                  <ReportExportButtons
                    data={exportData}
                    filename={`ministry-report-${format(new Date(), "yyyy-MM-dd")}`}
                  />
                </div>
              )}

              <div className="grid gap-4 md:grid-cols-3">
                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm font-medium">Total Ministries</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">{ministryData.stats.total}</div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm font-medium">Active</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold text-green-600">{ministryData.stats.active}</div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm font-medium">Inactive</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold text-muted-foreground">{ministryData.stats.inactive}</div>
                  </CardContent>
                </Card>
              </div>

              <Card>
                <CardHeader>
                  <CardTitle>Ministries Overview</CardTitle>
                  <CardDescription>All ministries with member counts</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    {ministryData.ministries.map((ministry: any) => (
                      <div key={ministry.id} className="flex items-center justify-between p-4 border rounded-lg">
                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            <p className="font-medium">{ministry.name}</p>
                            <Badge variant={ministry.is_active ? "default" : "secondary"}>
                              {ministry.is_active ? "Active" : "Inactive"}
                            </Badge>
                          </div>
                          {ministry.leader_name && (
                            <p className="text-sm text-muted-foreground mt-1">Leader: {ministry.leader_name}</p>
                          )}
                        </div>
                        <div className="text-right">
                          <div className="text-2xl font-bold">{ministry.member_count}</div>
                          <p className="text-xs text-muted-foreground">members</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </>
          )}
        </TabsContent>

        {/* System Reports (Admin only) */}
        {user.role === "admin" && (
          <TabsContent value="system" className="space-y-6">
            {systemData && (
              <>
                {exportData && (
                  <div className="flex justify-end">
                    <ReportExportButtons
                      data={exportData}
                      filename={`system-audit-report-${format(new Date(), "yyyy-MM-dd")}`}
                    />
                  </div>
                )}

                <div className="grid gap-4 md:grid-cols-3">
                  <Card>
                    <CardHeader className="pb-3">
                      <CardTitle className="text-sm font-medium">Total Logs</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl font-bold">{systemData.stats.total}</div>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader className="pb-3">
                      <CardTitle className="text-sm font-medium">Unique Users</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl font-bold text-blue-600">{systemData.stats.unique_users}</div>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader className="pb-3">
                      <CardTitle className="text-sm font-medium">Tables Affected</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl font-bold text-purple-600">{systemData.stats.tables_affected}</div>
                    </CardContent>
                  </Card>
                </div>

                <div className="grid gap-6 lg:grid-cols-3">
                  <Card>
                    <CardHeader>
                      <CardTitle>By Action</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-2">
                        {systemData.byAction.map((item: any) => (
                          <div key={item.action} className="flex items-center justify-between p-3 border rounded-lg">
                            <span className="font-medium text-sm">{item.action}</span>
                            <Badge variant="secondary">{item.count}</Badge>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader>
                      <CardTitle>By Table</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-2">
                        {systemData.byTable.map((item: any) => (
                          <div key={item.table_name} className="flex items-center justify-between p-3 border rounded-lg">
                            <span className="font-medium text-sm">{item.table_name}</span>
                            <Badge variant="secondary">{item.count}</Badge>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader>
                      <CardTitle>By User</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-2">
                        {systemData.byUser.map((item: any, index: number) => (
                          <div key={index} className="flex items-center justify-between p-3 border rounded-lg">
                            <div>
                              <span className="font-medium text-sm">{item.full_name || "Unknown"}</span>
                              {item.role && (
                                <p className="text-xs text-muted-foreground">{item.role}</p>
                              )}
                            </div>
                            <Badge variant="secondary">{item.count}</Badge>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </>
            )}
          </TabsContent>
        )}
      </Tabs>
    </div>
  )
}

