"use client"

import { useState } from "react"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ReportFilters, DateRangePreset } from "@/components/report-filters"
import { ReportExportButtons } from "@/components/report-export-buttons"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { ExportData } from "@/lib/export-utils"
import { format } from "date-fns"

interface ReportsClientWrapperProps {
  initialDateRange?: DateRangePreset
  initialStartDate?: Date
  initialEndDate?: Date
  reportType: string
  children: React.ReactNode
  onReportTypeChange?: (type: string) => void
  exportData?: ExportData
  exportFilename?: string
  chartElementId?: string
  showCategoryFilter?: boolean
  categories?: { id: string; name: string }[]
}

export function ReportsClientWrapper({
  initialDateRange = "this_month",
  initialStartDate,
  initialEndDate,
  reportType,
  children,
  onReportTypeChange,
  exportData,
  exportFilename = "report",
  chartElementId,
  showCategoryFilter = false,
  categories = [],
}: ReportsClientWrapperProps) {
  const [dateRange, setDateRange] = useState<DateRangePreset>(initialDateRange)
  const [startDate, setStartDate] = useState<Date | undefined>(initialStartDate)
  const [endDate, setEndDate] = useState<Date | undefined>(initialEndDate)
  const [categoryFilter, setCategoryFilter] = useState<string>("all")
  const [isExporting, setIsExporting] = useState(false)

  const handleExportStart = () => setIsExporting(true)
  const handleExportComplete = () => setIsExporting(false)

  return (
    <div className="space-y-6">
      <ReportFilters
        dateRange={dateRange}
        onDateRangeChange={setDateRange}
        startDate={startDate}
        endDate={endDate}
        onStartDateChange={setStartDate}
        onEndDateChange={setEndDate}
        categoryFilter={categoryFilter}
        onCategoryFilterChange={setCategoryFilter}
        categories={categories}
        showCategoryFilter={showCategoryFilter}
      />

      {exportData && (
        <div className="flex justify-end">
          <ReportExportButtons
            data={exportData}
            filename={exportFilename}
            chartElementId={chartElementId}
            includeCharts={!!chartElementId}
            onExportStart={handleExportStart}
            onExportComplete={handleExportComplete}
          />
        </div>
      )}

      {children}
    </div>
  )
}

